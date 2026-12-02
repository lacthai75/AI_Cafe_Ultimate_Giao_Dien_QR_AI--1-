import { GuestOrderView } from "@/components/ultimate/GuestOrderView";
export default async function GuestPage({ params }: { params: Promise<{ table: string }> }) {
  const { table } = await params;
  return <GuestOrderView table={table}/>;
}
