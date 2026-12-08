import { networkInterfaces } from "node:os";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const interfaces = Object.entries(networkInterfaces()).flatMap(([name, networks]) =>
    (networks ?? [])
      .filter(network => !network.internal && network.family === "IPv4")
      .map(network => ({ name, address: network.address })),
  );
  const priority = (name: string, address: string) => {
    if (address.startsWith("169.254.")) return 3;
    if (/wi.?fi|wlan/i.test(name)) return 0;
    if (/ethernet/i.test(name)) return 1;
    return 2;
  };
  interfaces.sort((a, b) => priority(a.name, a.address) - priority(b.name, b.address));
  const url = new URL(request.url);
  const publicUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");
  return NextResponse.json({
    hosts: [...new Set(interfaces.map(network => network.address))],
    interfaces,
    protocol: url.protocol.replace(":", ""),
    port: url.port,
    publicUrl: publicUrl && /^https?:\/\/[^/\s]+$/i.test(publicUrl) ? publicUrl : null,
  });
}
