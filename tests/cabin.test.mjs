import test from "node:test";
import assert from "node:assert/strict";
import { detectPhase, nextPhase } from "../lib/phases.ts";
import { gradeLanding } from "../lib/landing.ts";
import { announcementsForPhase, defaultPlan, passengerAnnouncement } from "../lib/announcements.ts";
import { boardingCall, serviceRatio } from "../lib/cabinOps.ts";
import { cabinMessage, localCrewReply } from "../lib/crew.ts";
import { translateCabinMessage } from "../lib/translatePa.ts";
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

test("l'embarquement annonce la porte et le retard", () => {
  const plan = { ...defaultPlan(), delayMin: 20 };
  const list = announcementsForPhase("boarding", {
    plan,
    hour: 9,
    originWx: null,
    destWx: null,
    eteMinutes: 35,
    cruiseAltFt: 24000,
  });
  assert.ok(list.some((a) => a.title === "Porte" && a.text.includes("B12")));
  assert.ok(list.some((a) => a.title === "Retard" && a.text.includes("20")));
});

test("un message passagers devient une annonce cabine", () => {
  const action = localCrewReply("annonce aux passagers que nous attendons une correspondance", defaultPlan(), "boarding");
  assert.equal(action.type, "announce");
  assert.equal(action.key, "passenger");
  const pa = passengerAnnouncement("Nous attendons une correspondance.", "boarding", defaultPlan());
  assert.equal(pa.length, 2);
  assert.ok(pa[0].text.includes("correspondance"));
  assert.equal(cabinMessage("annonce aux passagers que nous attendons une correspondance"), "Nous attendons une correspondance.");
  assert.equal(translateCabinMessage("Nous attendons une correspondance.", "en"), "We are waiting for a connecting flight.");
  assert.ok(pa.some((a) => a.lang === "en" && a.text.includes("connecting flight")));
});

test("l'appel d'embarquement avance par groupes", () => {
  assert.equal(boardingCall("boarding", 4).label, "Groupe 1");
  assert.equal(boardingCall("boarding", 20).label, "Groupe 2");
  assert.equal(boardingCall("doors", 0).label, "Dernier appel");
  assert.equal(serviceRatio("cruise", 35, 70, true), 50);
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
