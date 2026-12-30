import { airportOrFallback } from "./airports";
import type { FlightPlan } from "./types";

type AnyRec = Record<string, unknown>;

function rec(value: unknown): AnyRec {
  return value && typeof value === "object" ? (value as AnyRec) : {};
}

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function num(value: unknown, fallback = 0): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function planFromSimbrief(raw: unknown, base: FlightPlan): FlightPlan {
  const data = rec(raw);
  const general = rec(data.general);
  const origin = rec(data.origin);
  const dest = rec(data.destination);
  const aircraft = rec(data.aircraft);
  const times = rec(data.times);
  const params = rec(data.params);

  const originIcao = str(origin.icao_code, base.originIcao).toUpperCase();
  const destIcao = str(dest.icao_code, base.destIcao).toUpperCase();
  const originApt = airportOrFallback(originIcao, str(origin.name), num(origin.pos_lat, NaN), num(origin.pos_long, NaN));
  const destApt = airportOrFallback(destIcao, str(dest.name), num(dest.pos_lat, NaN), num(dest.pos_long, NaN));

  const eteSec = num(times.est_time_enroute, base.eteMinutes * 60);
  const cruise = num(general.initial_altitude, base.cruiseAltFt);

  return {
    ...base,
    airline: str(general.icao_airline, base.airlineCode) === base.airlineCode ? base.airline : str(general.icao_airline, base.airline),
    airlineCode: str(general.icao_airline, base.airlineCode).toUpperCase(),
    flightNumber: str(general.flight_number, base.flightNumber),
    aircraft: str(aircraft.name, str(aircraft.icaocode, base.aircraft)),
    originIcao,
    originCity: originApt.cityFr || str(origin.name, originIcao),
    destIcao,
    destCity: destApt.cityFr || str(dest.name, destIcao),
    originLat: Number.isFinite(num(origin.pos_lat, NaN)) ? num(origin.pos_lat) : originApt.lat,
    originLon: Number.isFinite(num(origin.pos_long, NaN)) ? num(origin.pos_long) : originApt.lon,
    destLat: Number.isFinite(num(dest.pos_lat, NaN)) ? num(dest.pos_lat) : destApt.lat,
    destLon: Number.isFinite(num(dest.pos_long, NaN)) ? num(dest.pos_long) : destApt.lon,
    cruiseAltFt: cruise > 1000 ? cruise : base.cruiseAltFt,
    eteMinutes: eteSec > 0 ? Math.round(eteSec / 60) : base.eteMinutes,
    route: str(general.route, base.route),
    source: "simbrief",
    scenario: base.scenario || str(params.steerpoints, ""),
  };
}
