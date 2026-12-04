import "./style.css";
import "@fontsource/tajawal/400.css";
import "@fontsource/tajawal/700.css";
import "@fontsource/tajawal/900.css";
import { Shell } from "./shell";
export const metadata = {
  title: "Bun & Bean | مطعم وكافيه",
  description:
    "اكتشف المنيو واختر البرجر والبيتزا والقهوة المفضلة لك للاستلام أو التوصيل في القاهرة.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
