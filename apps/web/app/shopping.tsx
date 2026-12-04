"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { CheckCircle, ShoppingBag } from "lucide-react";
import {
  useCart,
  useMenu,
  useConfig,
  lineKey,
  money,
  api,
  Order,
  statuses,
  methods,
} from "./data";
import { Photo } from "./catalog";
function Step({ value, set }: { value: number; set: (n: number) => void }) {
  return (
    <div className="step">
      <button
        aria-label="زيادة الكمية"
        disabled={value >= 50}
        onClick={() => set(value + 1)}
      >
        +
      </button>
      <b>{value}</b>
      <button
        aria-label="تقليل الكمية"
        disabled={value <= 1}
        onClick={() => set(value - 1)}
      >
        −
      </button>
    </div>
  );
}
export function Details({ slug }: { slug: string }) {
  const m = useMenu(),
    p = m.data?.products.find((p) => p.slug === slug),
    [variant, v] = useState(""),
    [addons, a] = useState<string[]>([]),
    [quantity, q] = useState(1),
    [note, n] = useState(""),
    [message, msg] = useState(""),
    add = useCart((s) => s.add),
    r = useConfig().data;
  if (!p)
    return (
      <section>
        {m.isPending
          ? "جاري التحميل…"
          : m.isError
            ? "تعذر تحميل الصنف"
            : "الصنف غير موجود"}
      </section>
    );
  const size = p.variants.find((x) => x.id === variant),
    extras = p.addons.filter((x) => addons.includes(x.id)),
    unit = (size?.price ?? p.price) + extras.reduce((s, x) => s + x.price, 0);
  return (
    <section className="info">
      <Photo src={p.image} alt={p.name} />
      <div>
        <Link href="/menu">← المنيو</Link>
        <h1>{p.name}</h1>
        <p>{p.description}</p>
        <strong>{money(unit)}</strong>
        {p.variants.length > 0 && (
          <fieldset>
            <legend>اختر الحجم</legend>
            {p.variants.map((x) => (
              <label key={x.id}>
                <input
                  type="radio"
                  name="size"
                  checked={variant === x.id}
                  onChange={() => v(x.id)}
                />
                {x.name} · {money(x.price)}
              </label>
            ))}
          </fieldset>
        )}
        {p.addons.length > 0 && (
          <fieldset>
            <legend>إضافات</legend>
            {p.addons.map((x) => (
              <label key={x.id}>
                <input
                  type="checkbox"
                  checked={addons.includes(x.id)}
                  onChange={(e) =>
                    a(
                      e.target.checked
                        ? [...addons, x.id]
                        : addons.filter((id) => id !== x.id),
                    )
                  }
                />
                {x.name} · {money(x.price)}
              </label>
            ))}
          </fieldset>
        )}
        <label>
          ملاحظات التحضير
          <textarea
            maxLength={200}
            value={note}
            onChange={(e) => n(e.target.value)}
          />
        </label>
        <Step value={quantity} set={q} />
        <button
          className="btn"
          disabled={!r?.open || !p.available || (!!p.variants.length && !size)}
          onClick={() => {
            add({
              product: p.id,
              slug,
              variant: variant || undefined,
              addons,
              note,
              quantity,
              unit,
              name: p.name,
              image: p.image,
              options: [size?.name, ...extras.map((x) => x.name)]
                .filter(Boolean)
                .join("، "),
            });
            msg("تمت الإضافة إلى السلة");
          }}
        >
          {!p.available ? "غير متاح" : !r?.open ? "الطلبات مغلقة" : "أضف للسلة"}{" "}
          · {money(unit * quantity)}
        </button>
        <p className={message ? "toast" : ""} role="status">
          {message} {message && <Link href="/cart">عرض السلة ←</Link>}
        </p>
      </div>
    </section>
  );
}
export function Cart() {
  const { lines, save } = useCart();
  return (
    <section>
      <small>YOUR BAG</small>
      <h1>سلة الطلبات</h1>
      {lines.length === 0 ? (
        <Empty />
      ) : (
        <>
          <AnimatePresence>
            {lines.map((l, i) => (
              <motion.article
                exit={{ opacity: 0, x: 8 }}
                transition={{ duration: 0.18 }}
                className="cartline"
                key={lineKey(l)}
              >
                <Photo src={l.image} alt="" />
                <div>
                  <h3>{l.name}</h3>
                  <p>
                    {l.options} {l.note}
                  </p>
                  <strong>{money(l.unit * l.quantity)}</strong>
                </div>
                <Step
                  value={l.quantity}
                  set={(quantity) =>
                    save(
                      lines.map((x, j) => (i === j ? { ...x, quantity } : x)),
                    )
                  }
                />
                <button onClick={() => save(lines.filter((_, j) => i !== j))}>
                  إزالة
                </button>
              </motion.article>
            ))}
          </AnimatePresence>
          <h2>
            المجموع {money(lines.reduce((s, l) => s + l.unit * l.quantity, 0))}
          </h2>
          <div className="row">
            <Link className="btn" href="/checkout">
              إتمام الطلب ←
            </Link>
            <Link href="/menu">متابعة التسوق</Link>
          </div>
        </>
      )}
    </section>
  );
}
function Empty() {
  return (
    <div className="panel">
      <ShoppingBag />
      <h2>السلة فاضية</h2>
      <Link className="btn" href="/menu">
        استكشف المنيو
      </Link>
    </div>
  );
}
const fields = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().regex(/^\+?[0-9]{10,15}$/),
  method: z.enum(["pickup", "delivery"]),
  zone: z.string(),
  address: z.string().max(300),
  note: z.string().max(300),
});
export function Checkout() {
  const { lines, save } = useCart(),
    m = useMenu(),
    config = useConfig(),
    r = config.data,
    router = useRouter(),
    [err, error] = useState(""),
    { register, watch, handleSubmit, formState } = useForm<
      z.infer<typeof fields>
    >({
      defaultValues: {
        method: "pickup",
        name: "",
        phone: "",
        zone: "",
        address: "",
        note: "",
      },
    });
  const delivery = watch("method") === "delivery",
    zone = r?.zones.find((z) => z.id === watch("zone") && z.active),
    fee = delivery ? zone?.fee || 0 : 0,
    subtotal = lines.reduce((s, l) => s + l.unit * l.quantity, 0);
  const revisedPrices = new Map<string, number>();
  const problems = lines.flatMap((l) => {
    const p = m.data?.products.find((x) => x.id === l.product),
      v = p?.variants.find((x) => x.id === l.variant),
      a = p?.addons.filter((x) => l.addons.includes(x.id)) || [];
    if (
      !p ||
      !p.available ||
      (p.variants.length && !v) ||
      (!v && l.variant) ||
      a.length !== l.addons.length
    )
      return [l.name + " · الاختيارات غير متاحة، عدّل السلة"];
    const unit = (v?.price ?? p.price) + a.reduce((s, x) => s + x.price, 0);
    if (unit !== l.unit) revisedPrices.set(lineKey(l), unit);
    return unit !== l.unit ? [l.name + " · السعر الحالي " + money(unit)] : [];
  });
  if (!lines.length)
    return (
      <section>
        <Empty />
      </section>
    );
  return (
    <section>
      <h1>إتمام الطلب</h1>
      <div className="columns">
        <form
          onSubmit={handleSubmit(async (data) => {
            error("");
            try {
              const b = fields.parse(data);
              if (delivery && (!zone || !b.address.trim()))
                throw Error("اختر منطقة التوصيل واكتب العنوان");
              const payload = {
                ...b,
                fee,
                lines: lines.map(
                  ({ product, variant, addons, note, unit, quantity }) => ({
                    product,
                    variant,
                    addons,
                    note,
                    unit,
                    quantity,
                  }),
                ),
              };
              const signature = JSON.stringify(payload),
                saved = JSON.parse(
                  sessionStorage.getItem("checkout") || "null",
                ),
                key =
                  saved?.signature === signature
                    ? saved.key
                    : crypto.randomUUID();
              sessionStorage.setItem(
                "checkout",
                JSON.stringify({ signature, key }),
              );
              const order = await api<{ token: string }>("orders", {
                ...payload,
                key,
              });
              router.replace("/orders/" + order.token);
              save([]);
              sessionStorage.removeItem("checkout");
            } catch (e) {
              error(
                e instanceof z.ZodError
                  ? "راجع الاسم ورقم الهاتف"
                  : (e as Error).message,
              );
              m.refetch();
              config.refetch();
            }
          })}
        >
          <label>
            الاسم
            <input
              required
              minLength={2}
              maxLength={80}
              autoComplete="name"
              {...register("name")}
            />
          </label>
          <label>
            رقم الهاتف
            <input
              required
              type="tel"
              dir="ltr"
              pattern="[+]?[0-9]{10,15}"
              autoComplete="tel"
              {...register("phone")}
            />
          </label>
          <label>
            طريقة الاستلام
            <select {...register("method")}>
              <option value="pickup">استلام من الفرع</option>
              <option value="delivery">توصيل</option>
            </select>
          </label>
          {delivery && (
            <>
              <label>
                منطقة التوصيل
                <select required {...register("zone")}>
                  <option value="">اختر المنطقة</option>
                  {r?.zones
                    .filter((z) => z.active)
                    .map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name} · {money(z.fee)}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                العنوان بالتفصيل
                <textarea required {...register("address")} />
              </label>
            </>
          )}
          <label>
            ملاحظة للطلب
            <textarea maxLength={300} {...register("note")} />
          </label>
          <p role="alert">{err}</p>
          <button
            className="btn"
            disabled={
              !r?.open || formState.isSubmitting || !m.data || !!problems.length
            }
          >
            {!r?.open
              ? "الطلبات مغلقة حالياً"
              : formState.isSubmitting
                ? "جارٍ إرسال الطلب…"
                : "تأكيد الطلب"}
          </button>
        </form>
        <aside className="panel">
          <h2>ملخص الطلب</h2>
          {lines.map((l) => (
            <p key={lineKey(l)}>
              {l.name} × {l.quantity} · {money(l.quantity * l.unit)}
            </p>
          ))}
          <hr />
          <p>المجموع {money(subtotal)}</p>
          <p>التوصيل {money(fee)}</p>
          <h3>الإجمالي {money(fee + subtotal)}</h3>
          <p>{delivery ? "الدفع نقداً عند التوصيل" : "الدفع عند الاستلام"}</p>
          {m.data &&
            problems.map((s, i) => (
              <p role="alert" key={i}>
                {s}
              </p>
            ))}
          {revisedPrices.size > 0 && (
            <button
              onClick={() =>
                save(
                  lines.map((l) => ({
                    ...l,
                    unit: revisedPrices.get(lineKey(l)) ?? l.unit,
                  })),
                )
              }
            >
              اعتماد الأسعار الجديدة
            </button>
          )}
          <Link href="/cart">تعديل السلة</Link>
        </aside>
      </div>
    </section>
  );
}
export function Track({ token }: { token: string }) {
  const q = useQuery({
      queryKey: ["tracking", token],
      queryFn: () => api<Order>("orders/" + token),
      refetchInterval: (q) =>
        ["completed", "cancelled"].includes(q.state.data?.status || "")
          ? false
          : 10000,
      refetchIntervalInBackground: false,
    }),
    o = q.data;
  return (
    <section className="narrow">
      <CheckCircle className="confirm" size={42} />
      <h1>تتبع طلبك</h1>
      {!o ? (
        <p>{q.isError ? "تعذر العثور على الطلب" : "جارٍ التحميل…"}</p>
      ) : (
        <div className="panel">
          <small dir="ltr">#{o.reference}</small>
          <h2>{statuses[o.status]}</h2>
          <p>
            {methods[o.method]} {o.zone}
          </p>
          <ol>
            {(o.status === "cancelled"
              ? ["cancelled"]
              : [
                  "pending",
                  "confirmed",
                  "preparing",
                  o.method === "pickup" ? "ready" : "dispatched",
                  "completed",
                ]
            ).map((s) => (
              <li key={s} aria-current={s === o.status ? "step" : undefined}>
                {statuses[s]}
              </li>
            ))}
          </ol>
          {o.reason && <p>{o.reason}</p>}
          {o.items.map((i, n) => (
            <p key={n}>
              {i.name} × {i.quantity} {i.options} · {money(i.quantity * i.unit)}
            </p>
          ))}
          <h3>الإجمالي {money(o.total)}</h3>
          {q.isError && <p>تعذر التحديث. آخر حالة معروفة معروضة.</p>}
        </div>
      )}
    </section>
  );
}
