import { Details } from "../../shopping";
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return <Details slug={(await params).slug} />;
}
