import { networkInterfaces } from "node:os";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const hosts = new Set<string>();
  for (const interfaces of Object.values(networkInterfaces())) {
    for (const network of interfaces ?? []) {
      if (!network.internal && network.family === "IPv4") hosts.add(network.address);
    }
  }
  const url = new URL(request.url);
  return NextResponse.json({
    hosts: [...hosts],
    protocol: url.protocol.replace(":", ""),
    port: url.port,
  });
}
