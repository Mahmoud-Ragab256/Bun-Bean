"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import Link from "next/link";
import { ShoppingBag, Menu, X, Sandwich } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCart, useConfig, todayHours } from "./data";
import { MotionConfig } from "motion/react";
export function Brand() {
  return (
    <Link className="brand" href="/" dir="ltr">
      <Sandwich size={32} /> Bun <i>&</i> Bean
    </Link>
  );
}
const links = [
  ["/", "الرئيسية"],
  ["/menu", "المنيو"],
  ["/about", "عن المطعم"],
  ["/contact", "تواصل معنا"],
];
function Frame({ children }: { children: React.ReactNode }) {
  const path = usePathname(),
    [open, toggle] = useState(false),
    [mounted, setMounted] = useState(false),
    lines = useCart((s) => s.lines),
    r = useConfig().data;
  useEffect(() => {
    useCart.persist.rehydrate();
    setMounted(true);
  }, []);
  useEffect(() => {
    toggle(false);
  }, [path]);
  return (
    <>
      <a className="skip" href="#main">
        تخط إلى المحتوى
      </a>
      <header>
        <Brand />
        <nav data-open={open}>
          {links.map(([href, label]) => (
            <Link
              aria-current={path === href ? "page" : undefined}
              key={href}
              href={href}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="row">
          <Link className="bag" href="/cart">
            <ShoppingBag size={17} /> السلة{" "}
            <b key={mounted ? lines.reduce((n, l) => n + l.quantity, 0) : 0}>
              {mounted ? lines.reduce((a, l) => a + l.quantity, 0) : 0}
            </b>
          </Link>
          <button
            className="hamb"
            aria-label="قائمة التنقل"
            aria-expanded={open}
            onClick={() => toggle(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main id="main">{children}</main>
      <footer>
        <Brand />
        <span>
          {r?.address} · <bdi>{r?.phone}</bdi>
        </span>
        <Link href="/contact">{r ? todayHours(r) : "مواعيد العمل"}</Link>
        <Link href="/menu">المنيو</Link>
        <Link href="/photo-credits">مصادر الصور</Link>
        <small>مشروع تجريبي</small>
      </footer>
    </>
  );
}
export function Shell({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <MotionConfig reducedMotion="user">
        <Frame>{children}</Frame>
      </MotionConfig>
    </QueryClientProvider>
  );
}
