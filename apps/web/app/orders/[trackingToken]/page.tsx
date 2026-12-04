import { Track } from "../../shopping";
export default async function Page({
  params,
}: {
  params: Promise<{ trackingToken: string }>;
}) {
  return <Track token={(await params).trackingToken} />;
}
