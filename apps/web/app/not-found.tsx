import Link from "next/link";
export default function Missing() {
  return (
    <section>
      <h1>الصفحة غير موجودة</h1>
      <Link href="/menu">العودة للمنيو</Link>
    </section>
  );
}
