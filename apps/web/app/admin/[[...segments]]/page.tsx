import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Board } from "../board";
export default async function Page({
  params,
}: {
  params: Promise<{ segments?: string[] }>;
}) {
  const cookie = (await cookies()).get("bun_session");
  if (!cookie) redirect("/admin/login");
  const r = await fetch(
    (process.env.API_URL || "http://localhost:4000") + "/api/admin/session",
    { headers: { cookie: "bun_session=" + cookie.value }, cache: "no-store" },
  );
  if (!r.ok) redirect("/admin/login");
  return <Board parts={(await params).segments || []} />;
}
