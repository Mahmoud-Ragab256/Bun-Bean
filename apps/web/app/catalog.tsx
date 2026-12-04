"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  ArrowUpLeft,
  Search,
  Utensils,
  MapPin,
  Clock3,
} from "lucide-react";
import { useMenu, useConfig, Product, money, todayHours } from "./data";
const en: Record<string, string> = {
  burgers: "BURGERS",
  sandwich: "SANDWICHES",
  pizza: "PIZZA",
  sides: "SIDES",
  coffee: "HOT COFFEE",
  cold: "COLD DRINKS",
  sweets: "DESSERTS",
  pasta: "PASTA",
  salads: "SALADS",
  breakfast: "BREAKFAST",
  bakery: "BAKERY",
  soups: "SOUPS",
  rice: "RICE",
  wraps: "WRAPS & TACOS",
  tea: "TEA",
};
export function Photo({ src, alt }: { src: string; alt: string }) {
  return (
    <img
      src={src}
      alt={alt}
      onError={(e) => {
        e.currentTarget.onerror = null;
        e.currentTarget.src = "/fallback.svg";
      }}
    />
  );
}
export function Cards({ products }: { products: Product[] }) {
  return (
    <div className="cards">
      {products.map((p) => (
        <Link className="card" key={p.id} href={"/menu/" + p.slug}>
          <div className="cardimg">
            <Photo src={p.image} alt={p.name} />
          </div>
          <div>
            <small>{en[p.categoryId]}</small>
            <h3>{p.name}</h3>
            <p>{p.description}</p>
            <strong>{p.available ? money(p.price) : "غير متاح"}</strong>
            <ArrowUpLeft size={18} />
          </div>
        </Link>
      ))}
    </div>
  );
}
export function Home() {
  const m = useMenu(),
    r = useConfig().data;
  return (
    <>
      <section className="hero">
        <Photo src="/food/burgers.jpg" alt="برجر مشوي مع الجبنة والخضار" />
        <div className="shade" />
        <motion.div
          className="herocopy"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <span className="eyebrow">
            <i /> مطعم وكافيه · القاهرة
          </span>
          <h1>
            لقمة حلوة،
            <br />
            <em>ومزاج أروق.</em>
          </h1>
          <p>
            من أول قضمة برجر لآخر رشفة قهوة،
            <br />
            هتلاقي عندنا حاجة على مزاجك.
          </p>
          <div className="row">
            <Link className="btn" href="/menu">
              اطلب دلوقتي <ArrowLeft size={19} />
            </Link>
            <a className="ghost" href="#categories">
              استكشف المنيو
            </a>
          </div>
        </motion.div>
        <span className="herofoot" dir="ltr">
          BUN & BEAN <i /> KITCHEN + COFFEE
        </span>
      </section>
      <section id="categories">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="sectiontitle"
        >
          <div>
            <small>THE MENU</small>
            <h2>على مزاجك النهاردة</h2>
          </div>
          <Link href="/menu">المنيو بالكامل ←</Link>
        </motion.div>
        <div className="categories">
          {m.data?.categories.map((c) => (
            <Link key={c.id} href={"/menu?category=" + c.id}>
              <Photo
                src={
                  m.data.products.find((p) => p.categoryId === c.id)?.image ||
                  "/fallback.svg"
                }
                alt=""
              />
              <h3>{c.name}</h3>
            </Link>
          ))}
        </div>
      </section>
      <section>
        <small>HOUSE PICKS</small>
        <h2>اختيارات من المطبخ</h2>
        {m.isError ? (
          <button onClick={() => m.refetch()}>
            تعذر تحميل المنيو · حاول مجدداً
          </button>
        ) : (
          <Cards
            products={
              m.data?.products.filter((p) => p.featured).slice(0, 4) || []
            }
          />
        )}
      </section>
      <section className="intro">
        <Utensils />
        <h2>من مطبخ Bun & Bean</h2>
        <p>برجر على الشواية، بيتزا من الفرن، وقهوة نطحنها مع كل طلب.</p>
        <p>
          <MapPin size={16} /> {r?.address} ·{" "}
          <Link href="/contact">{r ? todayHours(r) : "مواعيد الفرع"}</Link>
        </p>
        <Link className="btn" href="/menu">
          اطلب دلوقتي ←
        </Link>
      </section>
    </>
  );
}
export function MenuPage() {
  const m = useMenu(),
    [cat, set] = useState(""),
    [search, find] = useState("");
  useEffect(() => {
    set(new URLSearchParams(location.search).get("category") || "");
  }, []);
  const list =
    m.data?.products.filter(
      (p) => (!cat || p.categoryId === cat) && p.name.includes(search.trim()),
    ) || [];
  return (
    <section>
      <small>KITCHEN + COFFEE</small>
      <h1>المنيو</h1>
      <label className="search">
        <Search />
        <input
          placeholder="ابحث باسم الصنف"
          aria-label="ابحث باسم الصنف"
          value={search}
          onChange={(e) => find(e.target.value)}
        />
        {search && <button onClick={() => find("")}>مسح</button>}
      </label>
      <div className="tabs">
        {[{ id: "", name: "الكل" }, ...(m.data?.categories || [])].map((c) => (
          <button
            aria-pressed={cat === c.id}
            onClick={() => set(c.id)}
            key={c.id}
          >
            {c.name}
          </button>
        ))}
      </div>
      {m.isPending ? (
        "جاري التحميل…"
      ) : m.isError ? (
        <button onClick={() => m.refetch()}>أعد المحاولة</button>
      ) : list.length ? (
        <Cards products={list} />
      ) : (
        <p>لا توجد أصناف مطابقة.</p>
      )}
    </section>
  );
}
export function Contact() {
  const r = useConfig().data;
  return (
    <section className="info">
      <Photo src="/food/coffee.jpg" alt="قهوة الفرع" />
      <div>
        <small>BUN & BEAN</small>
        <h1>تواصل معنا</h1>
        <p>للاستلام من الفرع أو الاستفسار عن طلبك.</p>
        <h3>
          <MapPin /> {r?.address}
        </h3>
        <a dir="ltr" href={"tel:" + r?.phone}>
          {r?.phone}
        </a>
        {r?.map && (
          <p>
            <a href={r.map}>موقع الفرع</a>
          </p>
        )}
        <h3>
          <Clock3 /> مواعيد العمل
        </h3>
        {r?.hours.map((h) => (
          <p key={h.day}>
            {
              [
                "الأحد",
                "الإثنين",
                "الثلاثاء",
                "الأربعاء",
                "الخميس",
                "الجمعة",
                "السبت",
              ][h.day]
            }{" "}
            ·{" "}
            {h.start === 0 && h.end === 1440
              ? "٢٤ ساعة"
              : h.start === h.end
                ? "مغلق"
                : [h.start, h.end]
                    .map(
                      (n) =>
                        Math.floor(n / 60) +
                        ":" +
                        String(n % 60).padStart(2, "0"),
                    )
                    .join(" – ")}
          </p>
        ))}
        <h3>مناطق التوصيل</h3>
        <ul className="zone-list">
          {r?.zones
            .filter((z) => z.active)
            .map((z) => (
              <li key={z.id}>
                {z.name}
                <strong>{money(z.fee)}</strong>
              </li>
            ))}
        </ul>
        <Link className="btn" href="/menu">
          استكشف المنيو
        </Link>
      </div>
    </section>
  );
}
