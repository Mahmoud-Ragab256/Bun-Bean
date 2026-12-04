import { PrismaClient } from "@prisma/client";
import { BadRequestException, ConflictException } from "@nestjs/common";
import { catalogOnly, previewRestaurant } from "./preview";
const databaseUrl =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL;
export const db = new PrismaClient({ datasourceUrl: databaseUrl });
export const include = { variants: true, addons: true };
export async function restaurant() {
  if (catalogOnly) return previewRestaurant();
  const [settings, hours, zones] = await Promise.all([
    db.restaurant.findUniqueOrThrow({ where: { id: 1 } }),
    db.hours.findMany({ orderBy: { day: "asc" } }),
    db.zone.findMany({ orderBy: { id: "asc" } }),
  ]);
  const now = new Intl.DateTimeFormat("en-US", {
    timeZone: settings.timezone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const part = (key: string) => now.find((x) => x.type === key)?.value || "";
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(
      part("weekday"),
    ),
    minute = Number(part("hour")) * 60 + Number(part("minute"));
  const open =
    !settings.paused &&
    hours.some((h) =>
      h.start < h.end
        ? h.day === day && minute >= h.start && minute < h.end
        : h.start > h.end &&
          ((h.day === day && minute >= h.start) ||
            ((h.day + 1) % 7 === day && minute < h.end)),
    );
  return { ...settings, hours, zones, open };
}
export function priceLine(
  p: {
    name: string;
    price: number;
    available: boolean;
    archived: boolean;
    variants: { id: string; name: string; price: number }[];
    addons: { id: string; name: string; price: number }[];
  },
  l: {
    quantity: number;
    variant?: string;
    addons: string[];
    note?: string;
    unit: number;
  },
) {
  if (!p.available || p.archived)
    throw new ConflictException(p.name + " غير متاح");
  const v = p.variants.find((x) => x.id === l.variant);
  if ((p.variants.length || l.variant) && !v)
    throw new BadRequestException("اختر حجماً صالحاً");
  const extras = p.addons.filter((x) => l.addons.includes(x.id));
  if (extras.length !== l.addons.length)
    throw new BadRequestException("إضافات غير صالحة");
  const unit =
    (v?.price ?? p.price) + extras.reduce((sum, x) => sum + x.price, 0);
  if (unit !== l.unit)
    throw new ConflictException("تغير سعر " + p.name + "، حدّث السلة");
  return {
    name: p.name,
    options: [v?.name, ...extras.map((x) => x.name)].filter(Boolean).join("، "),
    unit,
    quantity: l.quantity,
    note: l.note || "",
  };
}
export function nextStatus(status: string, method: string) {
  return (
    {
      pending: "confirmed",
      confirmed: "preparing",
      preparing: method === "pickup" ? "ready" : "dispatched",
      ready: "completed",
      dispatched: "completed",
    } as Record<string, string>
  )[status];
}
