import {
  Body,
  Controller,
  Get,
  Post,
  Param,
  ConflictException,
  NotFoundException,
  BadRequestException,
  Module,
} from "@nestjs/common";
import {
  IsArray,
  ArrayMinSize,
  ArrayMaxSize,
  IsString,
  MaxLength,
  MinLength,
  IsOptional,
  IsInt,
  Min,
  Max,
  IsIn,
  Matches,
  ValidateNested,
  IsUUID,
} from "class-validator";
import { Type } from "class-transformer";
import { randomBytes } from "crypto";
import { db, include, restaurant, priceLine } from "./store";
class Line {
  @IsString() product!: string;
  @IsOptional() @IsString() variant?: string;
  @IsArray() @ArrayMaxSize(20) @IsString({ each: true }) addons!: string[];
  @IsInt() @Min(1) @Max(50) quantity!: number;
  @IsOptional() @IsString() @MaxLength(200) note?: string;
  @IsInt() @Min(0) unit!: number;
}
class Checkout {
  @IsUUID() key!: string;
  @IsString() @MinLength(2) @MaxLength(80) name!: string;
  @Matches(/^\+?[0-9]{10,15}$/) phone!: string;
  @IsIn(["delivery", "pickup"]) method!: "delivery" | "pickup";
  @IsOptional() @IsString() @MaxLength(300) address?: string;
  @IsOptional() @IsString() zone?: string;
  @IsOptional() @IsString() @MaxLength(300) note?: string;
  @IsInt() @Min(0) fee!: number;
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => Line)
  lines!: Line[];
}
@Controller("orders")
class Orders {
  @Post() async create(@Body() b: Checkout) {
    const existing = () =>
      db.order.findUnique({ where: { key: b.key }, select: { token: true } });
    const old = await existing();
    if (old) return old;
    const r = await restaurant();
    if (!r.open) throw new ConflictException("المطعم مغلق للطلبات حالياً");
    const zone = r.zones.find((z) => z.id === b.zone && z.active);
    if (b.method === "delivery" && (!zone || !b.address?.trim()))
      throw new BadRequestException("اختر المنطقة واكتب العنوان");
    const fee = b.method === "delivery" ? zone!.fee : 0;
    if (fee !== b.fee) throw new ConflictException("تغيرت رسوم التوصيل");
    try {
      return await db.$transaction(async (tx) => {
        const products = await tx.product.findMany({
          where: { id: { in: b.lines.map((l) => l.product) } },
          include,
        });
        const items = b.lines.map((l) => {
          const p = products.find((p) => p.id === l.product);
          if (!p) throw new ConflictException("صنف غير متاح");
          return priceLine(p, l);
        });
        return tx.order.create({
          data: {
            key: b.key,
            token: randomBytes(32).toString("hex"),
            reference: randomBytes(6).toString("hex").toUpperCase(),
            method: b.method,
            name: b.name,
            phone: b.phone,
            note: b.note || "",
            zone: b.method === "delivery" ? zone!.name : "",
            address: b.method === "delivery" ? b.address! : "",
            fee,
            total: fee + items.reduce((s, i) => s + i.unit * i.quantity, 0),
            items: { create: items },
          },
          select: { token: true },
        });
      });
    } catch (e) {
      const duplicate = await existing();
      if (duplicate) return duplicate;
      throw e;
    }
  }
  @Get(":token") async track(@Param("token") token: string) {
    const o = await db.order.findUnique({
      where: { token },
      select: {
        reference: true,
        method: true,
        status: true,
        zone: true,
        total: true,
        fee: true,
        items: {
          select: { name: true, options: true, quantity: true, unit: true },
        },
        reason: true,
      },
    });
    if (!o) throw new NotFoundException();
    return o;
  }
}
@Module({ controllers: [Orders] })
export class OrdersModule {}
