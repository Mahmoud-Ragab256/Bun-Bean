"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useQuery } from "@tanstack/react-query";
export type Option = { id: string; name: string; price: number };
export type Product = Option & {
  slug: string;
  description: string;
  image: string;
  categoryId: string;
  available: boolean;
  featured: boolean;
  archived: boolean;
  variants: Option[];
  addons: Option[];
};
export type Category = { id: string; name: string; position: number };
export type Config = {
  phone: string;
  address: string;
  map: string;
  publicUrl: string;
  timezone: string;
  paused: boolean;
  open: boolean;
  hours: { day: number; start: number; end: number }[];
  zones: { id: string; name: string; fee: number; active: boolean }[];
};
export type Line = {
  product: string;
  variant?: string;
  addons: string[];
  note: string;
  unit: number;
  quantity: number;
  name: string;
  options: string;
  image: string;
  slug: string;
};
export type Order = {
  id: string;
  reference: string;
  status: string;
  method: string;
  total: number;
  fee: number;
  zone: string;
  reason: string;
  name: string;
  phone: string;
  address: string;
  note: string;
  items: {
    name: string;
    unit: number;
    quantity: number;
    options: string;
    note: string;
  }[];
};
export function todayHours(config: Config) {
  const weekday = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    timeZone: config.timezone,
  }).format(new Date());
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(
    weekday,
  );
  const h = config.hours.find((row) => row.day === day);
  if (!h || h.start === h.end) return "مغلق اليوم";
  if (h.start === 0 && h.end === 1440) return "مفتوح ٢٤ ساعة";
  const time = (n: number) =>
    Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
  return "اليوم " + time(h.start) + " – " + time(h.end);
}
export const money = (n: number) =>
  new Intl.NumberFormat("ar-EG", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(n / 100);
export async function api<T>(
  path: string,
  body?: unknown,
  method = "POST",
): Promise<T> {
  const res = await fetch("/api/" + path, {
    method: body === undefined ? "GET" : method,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw Error(
      Array.isArray(err.message)
        ? err.message.join("، ")
        : err.message || "تعذر الاتصال، حاول مرة أخرى",
    );
  }
  return res.json();
}
export function useMenu() {
  return useQuery({
    queryKey: ["menu"],
    queryFn: () =>
      api<{
        products: Product[];
        categories: Category[];
        images: { path: string; name: string }[];
      }>("menu"),
  });
}
export function useConfig() {
  return useQuery({
    queryKey: ["restaurant"],
    queryFn: () => api<Config>("restaurant"),
  });
}
export const lineKey = (l: Line) =>
  JSON.stringify([l.product, l.variant || "", l.addons.slice().sort(), l.note]);
export const useCart = create<{
  lines: Line[];
  save: (lines: Line[]) => void;
  add: (line: Line) => void;
}>()(
  persist(
    (set, get) => ({
      lines: [],
      save: (lines) => set({ lines }),
      add: (line) => {
        const lines = get().lines;
        const same = lines.find((l) => lineKey(l) === lineKey(line));
        set({
          lines: same
            ? lines.map((l) =>
                l === same
                  ? {
                      ...line,
                      quantity: Math.min(50, l.quantity + line.quantity),
                    }
                  : l,
              )
            : [...lines, line],
        });
      },
    }),
    { name: "bun-bean-cart-v1", skipHydration: true },
  ),
);
export const statuses: Record<string, string> = {
  pending: "بانتظار التأكيد",
  confirmed: "تم التأكيد",
  preparing: "قيد التحضير",
  ready: "جاهز للاستلام",
  dispatched: "في الطريق",
  completed: "مكتمل",
  cancelled: "ملغي",
};
export const methods: Record<string, string> = {
  pickup: "استلام من الفرع",
  delivery: "توصيل",
};
