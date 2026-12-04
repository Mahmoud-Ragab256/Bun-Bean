import { menuImages } from "./menu-images";
import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Patch,
  Query,
  Req,
  Res,
  UseGuards,
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  Module,
} from "@nestjs/common";
import {
  IsString,
  IsEmail,
  MaxLength,
  MinLength,
  IsInt,
  Min,
  Max,
  IsBoolean,
  IsIn,
  Matches,
  IsArray,
  ValidateNested,
  IsTimeZone,
  IsUrl,
  ArrayMaxSize,
  ArrayMinSize,
  Equals,
} from "class-validator";
import { Type } from "class-transformer";
import { Request, Response } from "express";
import { compare } from "bcryptjs";
import { randomBytes, createHash, randomUUID } from "crypto";
import { Status } from "@prisma/client";
import { db, include, nextStatus } from "./store";
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
function origin(req: Request) {
  if (req.headers.origin !== process.env.WEB_ORIGIN)
    throw new ForbiddenException();
}
function token(req: Request) {
  return (
    /(?:^|;\s*)bun_session=([0-9a-f]{64})(?:;|$)/.exec(
      req.headers.cookie || "",
    )?.[1] || ""
  );
}
@Injectable()
class Guard implements CanActivate {
  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<Request>();
    const session = await db.session.findUnique({
      where: { digest: digest(token(req)) },
      include: { admin: true },
    });
    if (
      !session ||
      session.expires <= new Date() ||
      session.admin.role !== "admin"
    )
      throw new UnauthorizedException();
    if (req.method !== "GET") origin(req);
    return true;
  }
}
class Login {
  @IsEmail() email!: string;
  @IsString() @MaxLength(128) password!: string;
}
@Controller("auth")
class Auth {
  @Post("login") async login(
    @Body() b: Login,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    origin(req);
    const user = await db.admin.findUnique({ where: { email: b.email } });
    if (!user || !(await compare(b.password, user.hash)))
      throw new UnauthorizedException();
    const id = randomBytes(32).toString("hex"),
      maxAge = 8 * 3600000;
    await db.session.create({
      data: {
        digest: digest(id),
        adminId: user.id,
        expires: new Date(Date.now() + maxAge),
      },
    });
    res.cookie("bun_session", id, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      maxAge,
      path: "/",
    });
    return { ok: true };
  }
  @UseGuards(Guard) @Post("logout") async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    await db.session.deleteMany({ where: { digest: digest(token(req)) } });
    res.clearCookie("bun_session");
    return { ok: true };
  }
}
class Option {
  @IsString() @MinLength(1) @MaxLength(80) name!: string;
  @IsInt() @Min(0) @Max(1000000) price!: number;
}
class Product extends Option {
  @Matches(/^[a-z0-9-]{1,80}$/) slug!: string;
  @IsString() @MaxLength(600) description!: string;
  @IsIn(menuImages.map((image) => image.path))
  image!: string;
  @IsString() categoryId!: string;
  @IsBoolean() available!: boolean;
  @IsBoolean() featured!: boolean;
  @IsBoolean() archived!: boolean;
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => Option)
  variants!: Option[];
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => Option)
  addons!: Option[];
}
class Category {
  @IsString() @MinLength(1) @MaxLength(80) name!: string;
  @IsInt() @Min(0) position!: number;
}
class Update {
  @IsIn(Object.values(Status)) from!: Status;
  @IsIn(Object.values(Status)) to!: Status;
  @IsString() @MaxLength(200) reason!: string;
}
class Hour {
  @IsInt() @Min(0) @Max(6) day!: number;
  @Equals(0) start!: number;
  @Equals(1440) end!: number;
}
class Zone {
  @IsString() id!: string;
  @IsString() @MinLength(1) name!: string;
  @IsInt() @Min(0) @Max(1000000) fee!: number;
  @IsBoolean() active!: boolean;
}
class Config {
  @IsString() @MaxLength(40) phone!: string;
  @IsString() @MaxLength(300) address!: string;
  @Matches(/^(https?:\/\/[^\s]+)?$/) map!: string;
  @IsTimeZone() timezone!: string;
  @IsUrl({
    require_tld: false,
    protocols: ["http", "https"],
    require_protocol: true,
  })
  publicUrl!: string;
  @IsBoolean() paused!: boolean;
  @IsArray()
  @ArrayMinSize(7)
  @ArrayMaxSize(7)
  @ValidateNested({ each: true })
  @Type(() => Hour)
  hours!: Hour[];
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => Zone)
  zones!: Zone[];
}
@Controller("admin")
@UseGuards(Guard)
class Admin {
  @Get("session") session() {
    return { ok: true };
  }
  @Get("overview") async overview() {
    const r = await db.restaurant.findUniqueOrThrow({ where: { id: 1 } });
    const date = new Intl.DateTimeFormat("en-CA", {
      timeZone: r.timezone,
      dateStyle: "short",
    });
    const orders = await db.order.findMany({
      where: { createdAt: { gte: new Date(Date.now() - 27 * 3600000) } },
      orderBy: { createdAt: "desc" },
    });
    const today = orders.filter(
      (o) => date.format(o.createdAt) === date.format(new Date()),
    );
    return {
      count: today.length,
      pending: await db.order.count({ where: { status: "pending" } }),
      sales: today
        .filter((o) => o.status === "completed")
        .reduce((s, o) => s + o.total, 0),
      recent: await db.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
    };
  }
  @Get("orders") orders(@Query() q: Record<string, string>) {
    return db.order.findMany({
      where: {
        reference: { contains: q.search || "", mode: "insensitive" },
        status: Object.values(Status).includes(q.status as Status)
          ? (q.status as Status)
          : undefined,
        method:
          q.method === "delivery" || q.method === "pickup"
            ? q.method
            : undefined,
      },
      orderBy: { createdAt: "desc" },
      take: 20,
      skip: Math.min(100000, Math.max(0, Number(q.page) || 0)) * 20,
    });
  }
  @Get("orders/:id") order(@Param("id") id: string) {
    return db.order.findUniqueOrThrow({
      where: { id },
      include: { items: true },
    });
  }
  @Patch("orders/:id") async update(
    @Param("id") id: string,
    @Body() b: Update,
  ) {
    const o = await this.order(id);
    const next = nextStatus(o.status, o.method);
    if (
      !next ||
      o.status !== b.from ||
      (b.to !== next && !(b.to === "cancelled" && b.reason.trim()))
    )
      throw new ConflictException("تغيرت حالة الطلب أو الانتقال غير صالح");
    const result = await db.order.updateMany({
      where: { id, status: b.from },
      data: { status: b.to, reason: b.to === "cancelled" ? b.reason : "" },
    });
    if (!result.count) throw new ConflictException();
    return this.order(id);
  }
  @Get("products") products() {
    return db.product.findMany({ include, orderBy: { slug: "asc" } });
  }
  @Post("products/:id") async product(
    @Param("id") id: string,
    @Body() b: Product,
  ) {
    const { addons, variants, ...data } = b;
    if (id === "new")
      return db.product.create({
        data: {
          ...data,
          variants: { create: variants },
          addons: { create: addons },
        },
      });
    return db.product.update({
      where: { id },
      data: {
        ...data,
        variants: { deleteMany: {}, create: variants },
        addons: { set: [], create: addons },
      },
    });
  }
  @Post("categories/:id") category(
    @Param("id") id: string,
    @Body() b: Category,
  ) {
    return db.category.upsert({
      where: { id },
      create: { ...b, id: id === "new" ? randomUUID() : id },
      update: b,
    });
  }
  @Post("settings") async config(@Body() b: Config) {
    const { hours, zones, ...settings } = b;
    if (
      new Set(hours.map((h) => h.day)).size !== hours.length ||
      new Set(zones.map((z) => z.id)).size !== zones.length
    )
      throw new BadRequestException();
    await db.$transaction([
      db.restaurant.update({ where: { id: 1 }, data: settings }),
      db.hours.deleteMany(),
      db.hours.createMany({ data: hours }),
      db.zone.deleteMany(),
      db.zone.createMany({ data: zones }),
    ]);
    return { ok: true };
  }
}
@Module({ controllers: [Auth], providers: [Guard], exports: [Guard] })
class AuthModule {}
@Module({ imports: [AuthModule], controllers: [Admin] })
export class AdminModule {}
