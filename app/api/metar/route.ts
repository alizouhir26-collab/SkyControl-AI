import { NextResponse } from "next/server";
import { airportOrFallback } from "@/lib/airports";
import { allow, clientKey } from "@/lib/rateLimit";
import { sampleWeather, weatherFromMetar } from "@/lib/weather";

const ICAO_RE = /^[A-Z0-9]{3,4}$/;

export async function GET(request: Request) {
  if (!allow(`metar:${clientKey(request)}`, 20, 60_000)) {
    return NextResponse.json({ error: "Trop de demandes météo." }, { status: 429 });
  }

  const icao = (new URL(request.url).searchParams.get("icao") || "").trim().toUpperCase();
  if (!ICAO_RE.test(icao)) {
    return NextResponse.json({ error: "Code OACI invalide." }, { status: 400 });
  }

  const city = airportOrFallback(icao).cityFr;
  try {
    const response = await fetch(
      `https://aviationweather.gov/api/data/metar?ids=${encodeURIComponent(icao)}&format=json`,
      { cache: "no-store" },
    );
    if (!response.ok) {
      return NextResponse.json({ weather: sampleWeather(icao, city), sample: true });
    }
    const rows = (await response.json()) as Array<Record<string, unknown>>;
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row) {
      return NextResponse.json({ weather: sampleWeather(icao, city), sample: true });
    }
    const weather = weatherFromMetar(
      icao,
      {
        icaoId: String(row.icaoId || icao),
        rawOb: String(row.rawOb || ""),
        temp: typeof row.temp === "number" ? row.temp : undefined,
        wspd: typeof row.wspd === "number" ? row.wspd : undefined,
        wdir: typeof row.wdir === "number" ? row.wdir : undefined,
        cover: typeof row.cover === "string" ? row.cover : undefined,
      },
      city,
    );
    return NextResponse.json({ weather, sample: false, name: row.name || city });
  } catch {
    return NextResponse.json({ weather: sampleWeather(icao, city), sample: true });
  }
}
