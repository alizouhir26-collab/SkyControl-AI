import type { Weather } from "./types";

type MetarJson = {
  icaoId?: string;
  rawOb?: string;
  temp?: number;
  wspd?: number;
  wdir?: number;
  cover?: string;
  fltCat?: string;
  name?: string;
};

function skyFr(cover?: string): string {
  switch ((cover || "").toUpperCase()) {
    case "CAVOK":
    case "CLR":
    case "SKC":
      return "dégagé";
    case "FEW":
      return "peu nuageux";
    case "SCT":
      return "partiellement nuageux";
    case "BKN":
      return "nuageux";
    case "OVC":
      return "couvert";
    default:
      return "variable";
  }
}

function skyEn(cover?: string): string {
  switch ((cover || "").toUpperCase()) {
    case "CAVOK":
    case "CLR":
    case "SKC":
      return "clear";
    case "FEW":
      return "mostly clear";
    case "SCT":
      return "partly cloudy";
    case "BKN":
      return "cloudy";
    case "OVC":
      return "overcast";
    default:
      return "variable";
  }
}

export function weatherFromMetar(icao: string, row: MetarJson | null, city: string): Weather {
  const temp = typeof row?.temp === "number" ? row.temp : null;
  const wind = typeof row?.wspd === "number" ? row.wspd : null;
  const sky = skyFr(row?.cover);
  const skyEnglish = skyEn(row?.cover);
  const tempFr = temp === null ? "" : `, avec une température de ${Math.round(temp)} degrés`;
  const tempEn = temp === null ? "" : `, temperature ${Math.round(temp)} degrees`;
  const windFr = wind === null ? "" : `, vent ${Math.round(wind)} nœuds`;
  return {
    icao,
    raw: row?.rawOb || "",
    tempC: temp,
    windKt: wind,
    windDir: typeof row?.wdir === "number" ? row.wdir : null,
    sky,
    summaryFr: `À ${city}, le ciel est ${sky}${tempFr}${windFr}.`,
    summaryEn: `Weather in ${city} is ${skyEnglish}${tempEn}.`,
  };
}

export function sampleWeather(icao: string, city: string): Weather {
  return weatherFromMetar(
    icao,
    { icaoId: icao, rawOb: `METAR ${icao} SAMPLE`, temp: 22, wspd: 8, wdir: 240, cover: "FEW" },
    city,
  );
}
