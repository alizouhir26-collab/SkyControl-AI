import test from "node:test";
import assert from "node:assert/strict";
import { detectPhase, nextPhase } from "../lib/phases.ts";
import { gradeLanding } from "../lib/landing.ts";
import { announcementsForPhase, defaultPlan } from "../lib/announcements.ts";
import { localCrewReply } from "../lib/crew.ts";
import { demoTelemetry, phaseAtDemoTime } from "../lib/demo.ts";
import { generatePassengers, averageSatisfaction } from "../lib/passengers.ts";
import { distanceNm } from "../lib/geo.ts";

test("la démo avance de l'embarquement à l'arrivée", () => {
  assert.equal(phaseAtDemoTime(0).phase, "boarding");
  assert.equal(phaseAtDemoTime(10_000).phase, "arrival");
});

test("la télémétrie de démo quitte le sol en montée", () => {
  const plan = defaultPlan();
  const climbAt = 48 + 12 + 14 + 26 + 16 + 2;
  const tel = demoTelemetry(plan, climbAt);
  assert.equal(tel.onGround, false);
  assert.ok(tel.altitudeFt > 200);
});

test("la détection de phase MSFS reconnaît la croisière", () => {
  const phase = detectPhase("climb", {
    lat: 0,
    lon: 0,
    altitudeFt: 24000,
    altitudeAglFt: 23000,
    groundSpeedKt: 420,
    verticalSpeedFpm: 20,
    heading: 180,
    onGround: false,
    parkingBrake: false,
    enginesRunning: true,
    simTimeIso: new Date().toISOString(),
    source: "msfs",
  }, 24000);
  assert.equal(phase, "cruise");
  assert.equal(nextPhase("cruise"), "descent");
});

test("les annonces d'embarquement existent en français et en anglais", () => {
  const plan = defaultPlan();
  const list = announcementsForPhase("boarding", {
    plan,
    hour: 9,
    originWx: null,
    destWx: null,
    eteMinutes: 55,
    cruiseAltFt: 24000,
  });
  assert.ok(list.some((a) => a.lang === "fr" && a.text.includes("Casablanca") || a.text.includes("Marrakech")));
  assert.ok(list.some((a) => a.lang === "en"));
  assert.ok(list.every((a) => a.text.length > 40));
});

test("l'équipage refuse le service pendant le roulage", () => {
  const action = localCrewReply("lance le service repas", defaultPlan(), "taxi_out");
  assert.equal(action.type, "refuse");
});

test("l'équipage accepte une annonce de turbulences", () => {
  const action = localCrewReply("annonce des turbulences", defaultPlan(), "cruise");
  assert.equal(action.type, "announce");
});

test("la note d'atterrissage distingue un toucher doux d'un toucher dur", () => {
  assert.equal(gradeLanding(-120).grade, "parfait");
  assert.equal(gradeLanding(-520).grade, "dur");
});

test("les passagers sont générés avec une satisfaction moyenne", () => {
  const plan = defaultPlan();
  const pax = generatePassengers(plan, 12);
  assert.equal(pax.length, 12);
  assert.ok(averageSatisfaction(pax) > 50);
  assert.equal(new Set(pax.map((p) => p.name)).size, pax.length);
  assert.ok(pax.every((p) => !p.name.startsWith(`${plan.captainName} `) && !p.name.startsWith(`${plan.crewName} `)));
});

test("Casablanca et Marrakech sont séparées d'une distance plausible", () => {
  const nm = distanceNm(33.3675, -7.58997, 31.6069, -8.0363);
  assert.ok(nm > 80 && nm < 160);
});
