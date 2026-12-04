"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import QR from "qrcode";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  api,
  useMenu,
  useConfig,
  Product,
  Category,
  Config,
  Order,
  methods,
  statuses,
  money,
} from "../data";
const titles: Record<string, string> = {
  overview: "نظرة عامة",
  orders: "الطلبات",
  menu: "الأصناف",
  categories: "التصنيفات",
  settings: "إعدادات الفرع",
};
function Orders({ orders }: { orders: Order[] }) {
  return (
    <div>
      {orders.map((o) => (
        <Link className="cartline" key={o.id} href={"/admin/orders/" + o.id}>
          <bdi>{o.reference}</bdi>
          <b>{statuses[o.status]}</b>
          <span>{methods[o.method]}</span>
          <strong>{money(o.total)}</strong>
        </Link>
      ))}
      {!orders.length && <p>لا توجد طلبات.</p>}
    </div>
  );
}
function Overview() {
  const q = useQuery({
    queryKey: ["overview"],
    queryFn: () =>
      api<{ count: number; pending: number; sales: number; recent: Order[] }>(
        "admin/overview",
      ),
  });
  return q.data ? (
    <>
      <div className="metrics">
        {["طلبات اليوم", "بانتظار التأكيد", "مبيعات اليوم المكتملة"].map(
          (s, i) => (
            <div className="panel" key={s}>
              <p>{s}</p>
              <h2>{[q.data.count, q.data.pending, money(q.data.sales)][i]}</h2>
            </div>
          ),
        )}
      </div>
      <h2>أحدث الطلبات</h2>
      <Orders orders={q.data.recent} />
    </>
  ) : (
    <p>{q.isError ? "تعذر التحميل" : "جارٍ التحميل…"}</p>
  );
}
function OrderList() {
  const [search, s] = useState(""),
    [status, t] = useState(""),
    [method, m] = useState(""),
    [page, p] = useState(0),
    q = useQuery({
      queryKey: ["orders", search, status, method, page],
      queryFn: () =>
        api<Order[]>(
          "admin/orders?" +
            new URLSearchParams({ search, status, method, page: String(page) }),
        ),
    });
  return (
    <>
      <div className="row">
        <input
          aria-label="مرجع الطلب"
          placeholder="مرجع الطلب"
          value={search}
          onChange={(e) => {
            s(e.target.value);
            p(0);
          }}
        />
        {[
          [statuses, t],
          [methods, m],
        ].map(([opts, set], i) => (
          <select
            key={i}
            aria-label={i ? "طريقة الاستلام" : "الحالة"}
            onChange={(e) => {
              (set as typeof t)(e.target.value);
              p(0);
            }}
          >
            <option value="">الكل</option>
            {Object.entries(opts).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        ))}
      </div>
      <Orders orders={q.data || []} />
      <button disabled={!page} onClick={() => p(page - 1)}>
        السابق
      </button>{" "}
      <button disabled={q.data?.length !== 20} onClick={() => p(page + 1)}>
        التالي
      </button>
    </>
  );
}
function OrderView({ id }: { id: string }) {
  const q = useQuery({
      queryKey: ["order", id],
      queryFn: () => api<Order>("admin/orders/" + id),
    }),
    o = q.data,
    [reason, set] = useState(""),
    [err, show] = useState("");
  if (!o) return <p>{q.isError ? "تعذر تحميل الطلب" : "جارٍ التحميل…"}</p>;
  const next = (
    {
      pending: "confirmed",
      confirmed: "preparing",
      preparing: o.method === "pickup" ? "ready" : "dispatched",
      ready: "completed",
      dispatched: "completed",
    } as Record<string, string>
  )[o.status];
  async function change(to: string) {
    try {
      await api("admin/orders/" + id, { from: o!.status, to, reason }, "PATCH");
      show("");
    } catch (e) {
      show((e as Error).message);
    }
    await q.refetch();
  }
  return (
    <div className="panel">
      <bdi>{o.reference}</bdi>
      <h2>{statuses[o.status]}</h2>
      <p>
        {o.name} · <bdi>{o.phone}</bdi>
      </p>
      <p>
        {methods[o.method]} {o.zone} {o.address}
      </p>
      <p>{o.note}</p>
      {o.items.map((x, i) => (
        <p key={i}>
          {x.quantity} × {x.name} {x.options} · {money(x.unit)} {x.note}
        </p>
      ))}
      <h3>{money(o.total)}</h3>
      {next && (
        <>
          <button className="btn" onClick={() => change(next)}>
            {statuses[next]}
          </button>
          <label>
            سبب الإلغاء
            <input
              maxLength={200}
              value={reason}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <button disabled={!reason.trim()} onClick={() => change("cancelled")}>
            إلغاء الطلب
          </button>
        </>
      )}
      <p role="status">{err || o.reason}</p>
    </div>
  );
}
const labels: Record<string, string> = {
  slug: "رابط الصنف",
  name: "الاسم",
  description: "الوصف",
  price: "السعر بالقروش",
  image: "الصورة",
  categoryId: "التصنيف",
  available: "متاح",
  featured: "مميز",
  archived: "مؤرشف",
  variants: "الأحجام",
  addons: "الإضافات",
  position: "الترتيب",
  phone: "الهاتف",
  address: "العنوان",
  map: "رابط الخريطة",
  timezone: "المنطقة الزمنية",
  publicUrl: "رابط الموقع",
  paused: "إيقاف الطلبات",
  zones: "مناطق التوصيل",
  hours: "ساعات العمل",
  day: "اليوم (الأحد = 0)",
  start: "الفتح بالدقائق",
  end: "الإغلاق بالدقائق",
  fee: "الرسوم بالقروش",
  active: "متاحة",
  id: "المعرّف",
};
type Fields = Record<string, string | number | boolean | FieldsRow[]>;
type FieldsRow = Record<string, string | number | boolean>;
function Inputs({
  data,
  update,
  categories,
}: {
  data: Fields;
  update: (v: Fields) => void;
  categories: Category[];
}) {
  return (
    <>
      {Object.entries(data).map(([k, v]) => {
        const put = (x: Fields[string]) => update({ ...data, [k]: x });
        if (Array.isArray(v)) {
          return (
            <fieldset key={k}>
              <legend>{labels[k]}</legend>
              {v.map((row, i) => (
                <div className="subform" key={i}>
                  <Inputs
                    data={row}
                    categories={categories}
                    update={(x) =>
                      put(v.map((r, j) => (i === j ? (x as FieldsRow) : r)))
                    }
                  />
                  <button
                    type="button"
                    onClick={() => put(v.filter((_, j) => j !== i))}
                  >
                    إزالة
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  put([
                    ...v,
                    k === "zones"
                      ? {
                          id: crypto.randomUUID(),
                          name: "",
                          fee: 0,
                          active: true,
                        }
                      : k === "hours"
                        ? { day: 0, start: 0, end: 1440 }
                        : { name: "", price: 0 },
                  ])
                }
              >
                إضافة
              </button>
            </fieldset>
          );
        }
        const options =
          k === "categoryId"
            ? categories.map((c) => [c.id, c.name])
            : k === "image"
              ? [
                  "burgers",
                  "sandwich",
                  "pizza",
                  "sides",
                  "coffee",
                  "cold",
                  "sweets",
                ].map((x) => ["/food/" + x + ".jpg", x])
              : null;
        return (
          <label key={k}>
            {labels[k] || k}
            {options ? (
              <select value={String(v)} onChange={(e) => put(e.target.value)}>
                {options.map(([id, n]) => (
                  <option key={id} value={id}>
                    {n}
                  </option>
                ))}
              </select>
            ) : typeof v === "boolean" ? (
              <input
                type="checkbox"
                checked={v}
                onChange={(e) => put(e.target.checked)}
              />
            ) : (
              <input
                type={typeof v === "number" ? "number" : "text"}
                value={String(v)}
                onChange={(e) =>
                  put(
                    typeof v === "number"
                      ? Number(e.target.value)
                      : e.target.value,
                  )
                }
              />
            )}
          </label>
        );
      })}
    </>
  );
}
function Editor({ kind }: { kind: string }) {
  const menu = useMenu(),
    r = useConfig(),
    products = useQuery({
      queryKey: ["admin-products"],
      queryFn: () => api<Product[]>("admin/products"),
      enabled: kind === "menu",
    }),
    qc = useQueryClient(),
    [id, pick] = useState("new"),
    [data, set] = useState<Fields>({}),
    [message, msg] = useState("");
  useEffect(() => {
    const cats = menu.data?.categories || [];
    if (kind === "settings" && r.data) {
      const { open: _, ...config } = r.data;
      delete (config as Partial<Config> & { id?: number }).id;
      set(config);
    } else if (kind === "categories") {
      const c = cats.find((c) => c.id === id);
      set({ name: c?.name || "", position: c?.position || 0 });
    } else if (kind === "menu") {
      const p = products.data?.find((p) => p.id === id);
      set({
        name: p?.name || "",
        slug: p?.slug || "",
        description: p?.description || "",
        price: p?.price || 0,
        categoryId: p?.categoryId || cats[0]?.id || "",
        image: p?.image || "/food/burgers.jpg",
        available: p?.available ?? true,
        featured: p?.featured || false,
        archived: p?.archived || false,
        variants: p?.variants.map(({ name, price }) => ({ name, price })) || [],
        addons: p?.addons.map(({ name, price }) => ({ name, price })) || [],
      });
    }
  }, [id, kind, r.data, menu.data, products.data]);
  const rows = kind === "categories" ? menu.data?.categories : products.data;
  return (
    <div className="columns">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api(
              "admin/" +
                (kind === "settings"
                  ? "settings"
                  : (kind === "categories" ? "categories/" : "products/") + id),
              data,
            );
            await qc.invalidateQueries();
            msg("تم الحفظ");
          } catch (e) {
            msg((e as Error).message);
          }
        }}
      >
        {kind !== "settings" && (
          <label>
            اختر للتعديل
            <select value={id} onChange={(e) => pick(e.target.value)}>
              <option value="new">إضافة جديد</option>
              {rows?.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <Inputs
          data={data}
          update={set}
          categories={menu.data?.categories || []}
        />
        <button className="btn">حفظ التغييرات</button>
        <p role="status">{message}</p>
      </form>
      {kind === "settings" && r.data && (
        <Qr url={r.data.publicUrl.replace(/\/$/, "") + "/menu"} />
      )}
    </div>
  );
}
function Qr({ url }: { url: string }) {
  const [src, set] = useState("");
  useEffect(() => {
    QR.toDataURL(url, { width: 1024, margin: 4 }).then(set);
  }, [url]);
  return (
    <aside className="panel">
      <h2>رمز المنيو</h2>
      {src && (
        <>
          <img src={src} alt="رمز المنيو" />
          <a href={src} download="bun-bean-menu.png">
            تنزيل PNG
          </a>
        </>
      )}{" "}
      <button onClick={() => navigator.clipboard.writeText(url)}>
        نسخ الرابط
      </button>
    </aside>
  );
}
export function Board({ parts }: { parts: string[] }) {
  const kind = parts[0] || "overview";
  return (
    <section>
      <small>RESTAURANT ADMIN</small>
      <h1>{titles[kind] || "الصفحة غير موجودة"}</h1>
      <div className="tabs">
        {Object.entries(titles).map(([k, t]) => (
          <Link key={k} href={"/admin" + (k === "overview" ? "" : "/" + k)}>
            {t}
          </Link>
        ))}
        <button
          onClick={async () => {
            await api("auth/logout", {});
            location.assign("/admin/login");
          }}
        >
          خروج
        </button>
      </div>
      {kind === "overview" ? (
        <Overview />
      ) : kind === "orders" ? (
        parts[1] ? (
          <OrderView id={parts[1]} />
        ) : (
          <OrderList />
        )
      ) : titles[kind] ? (
        <Editor key={kind} kind={kind} />
      ) : null}
    </section>
  );
}
