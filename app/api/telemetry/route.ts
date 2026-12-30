import { NextResponse } from "next/server";
import type { Telemetry } from "@/lib/types";

let latest: Telemetry | null = null;
let updatedAt = 0;

const TOKEN = process.env.SKYCONTROL_BRIDGE_TOKEN || "skycontrol-local";

function authorized(request: Request): boolean {
  const header = request.headers.get("authorization") || "";
  return header === `Bearer ${TOKEN}`;
}

export async function GET() {
  if (!latest || Date.now() - updatedAt > 8000) {
    return NextResponse.json({ connected: false, telemetry: null });
  }
  return NextResponse.json({ connected: true, telemetry: latest, updatedAt });
}

export async function POST(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Jeton du pont MSFS invalide." }, { status: 401 });
  }

  let body: Partial<Telemetry>;
  try {
    body = (await request.json()) as Partial<Telemetry>;
  } catch {
    return NextResponse.json({ error: "Télémétrie illisible." }, { status: 400 });
  }

  const nums = [body.lat, body.lon, body.altitudeFt, body.groundSpeedKt, body.verticalSpeedFpm, body.heading];
  if (nums.some((n) => typeof n !== "number" || !Number.isFinite(n))) {
    return NextResponse.json({ error: "Télémétrie incomplète." }, { status: 400 });
  }

  latest = {
    lat: body.lat as number,
    lon: body.lon as number,
    altitudeFt: body.altitudeFt as number,
    altitudeAglFt: typeof body.altitudeAglFt === "number" ? body.altitudeAglFt : (body.altitudeFt as number),
    groundSpeedKt: body.groundSpeedKt as number,
    verticalSpeedFpm: body.verticalSpeedFpm as number,
    heading: body.heading as number,
    onGround: Boolean(body.onGround),
    parkingBrake: Boolean(body.parkingBrake),
    enginesRunning: Boolean(body.enginesRunning),
    simTimeIso: typeof body.simTimeIso === "string" ? body.simTimeIso : new Date().toISOString(),
    source: "msfs",
  };
  updatedAt = Date.now();
  return NextResponse.json({ ok: true });
}
