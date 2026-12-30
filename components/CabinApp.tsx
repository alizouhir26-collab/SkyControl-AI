"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AIRLINES } from "@/lib/airlines";
import { AIRPORTS, POIS, airportOrFallback } from "@/lib/airports";
import { announcementsForPhase, defaultPlan, passengerAnnouncement, specialAnnouncement } from "@/lib/announcements";
import { listVoices, pauseSpeech, playPaChime, resumeSpeech, setAmbienceLevel, speakLine, startCabinAmbience, stopCabinAmbience, stopSpeech } from "@/lib/audio";
import { announcementStatusFr, boardingCall, serviceRatio } from "@/lib/cabinOps";
import { SeatMap } from "@/components/SeatMap";
import { localCrewReply } from "@/lib/crew";
import { demoDurationSeconds, demoProgress, demoTelemetry, phaseAtDemoTime } from "@/lib/demo";
import { formatMinutes, uid } from "@/lib/format";
import { distanceNm } from "@/lib/geo";
import { gradeLanding } from "@/lib/landing";
import { clearLive, pushHistory, readAudioPrefs, readHistory, readPlanPrefs, saveAudioPrefs, saveLive, savePlanPrefs, type HistoryItem } from "@/lib/liveStore";
import {
  applyFlightStress,
  averageSatisfaction,
  generatePassengers,
  passengerRemark,
} from "@/lib/passengers";
import { PHASE_LABEL_FR, PHASE_ORDER, detectPhase, nextPhase, prevPhase } from "@/lib/phases";
import type {
  Announcement,
  AnnouncementLang,
  CabinEvent,
  ChatMessage,
  FlightPlan,
  LandingReport,
  LiveState,
  Passenger,
  PhaseId,
  Telemetry,
  Weather,
} from "@/lib/types";

const LANGS: { id: AnnouncementLang; label: string }[] = [
  { id: "fr", label: "Français" },
  { id: "en", label: "English" },
  { id: "ar", label: "العربية" },
  { id: "es", label: "Español" },
];

function emptyTelemetry(plan: FlightPlan): Telemetry {
  return {
    lat: plan.originLat,
    lon: plan.originLon,
    altitudeFt: 0,
    altitudeAglFt: 0,
    groundSpeedKt: 0,
    verticalSpeedFpm: 0,
    heading: 0,
    onGround: true,
    parkingBrake: true,
    enginesRunning: false,
    simTimeIso: new Date().toISOString(),
    source: "demo",
  };
}

export function CabinApp() {
  const [plan, setPlan] = useState<FlightPlan>(defaultPlan);
  const [mode, setMode] = useState<"demo" | "msfs">("demo");
  const [speed, setSpeed] = useState(1);
  const [simbriefUser, setSimbriefUser] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [phase, setPhase] = useState<PhaseId>("boarding");
  const [telemetry, setTelemetry] = useState<Telemetry>(emptyTelemetry(defaultPlan()));
  const [passengers, setPassengers] = useState<Passenger[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [events, setEvents] = useState<CabinEvent[]>([]);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [speaking, setSpeaking] = useState<Announcement | null>(null);
  const [weatherOrigin, setWeatherOrigin] = useState<Weather | null>(null);
  const [weatherDest, setWeatherDest] = useState<Weather | null>(null);
  const [landing, setLanding] = useState<LandingReport | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [msfsConnected, setMsfsConnected] = useState(false);
  const [minimal, setMinimal] = useState(false);
  const [track, setTrack] = useState<Array<{ lat: number; lon: number }>>([]);
  const [selectedPax, setSelectedPax] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.9);
  const [voiceName, setVoiceName] = useState("");
  const [voices, setVoices] = useState<string[]>([]);
  const [callBell, setCallBell] = useState<{ seat: string; name: string } | null>(null);
  const [serviceProgress, setServiceProgress] = useState(0);
  const [boardingLabel, setBoardingLabel] = useState("Groupe 1 · priorité et affaires");
  const [copied, setCopied] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const elapsedRef = useRef(0);
  const phaseRef = useRef<PhaseId>("boarding");
  const queueRef = useRef<Announcement[]>([]);
  const speakingRef = useRef(false);
  const announcedPoi = useRef(false);
  const turbulenceDone = useRef(false);
  const serviceDone = useRef(false);
  const landingArmed = useRef(false);
  const lastVs = useRef(0);
  const planRef = useRef(plan);
  const weatherRef = useRef({ origin: weatherOrigin, dest: weatherDest });
  const pausedRef = useRef(false);
  const mutedRef = useRef(false);
  const volumeRef = useRef(0.9);
  const voiceRef = useRef("");
  const callBellRef = useRef<{ seat: string; name: string } | null>(null);
  const bellDone = useRef(false);
  const boardingStarted = useRef(0);
  const passengersRef = useRef<Passenger[]>([]);

  planRef.current = plan;
  weatherRef.current = { origin: weatherOrigin, dest: weatherDest };
  pausedRef.current = paused;
  mutedRef.current = muted;
  volumeRef.current = volume;
  voiceRef.current = voiceName;
  callBellRef.current = callBell;
  passengersRef.current = passengers;

  const satisfaction = useMemo(() => averageSatisfaction(passengers), [passengers]);
  const remainingNm = distanceNm(telemetry.lat, telemetry.lon, plan.destLat, plan.destLon);
  const progress = finished
    ? 1
    : running
      ? mode === "demo"
        ? demoProgress(elapsedRef.current)
        : Math.max(0, Math.min(1, 1 - remainingNm / Math.max(1, distanceNm(plan.originLat, plan.originLon, plan.destLat, plan.destLon))))
      : 0;

  useEffect(() => {
    setHistory(readHistory());
    const saved = readPlanPrefs<FlightPlan>();
    if (saved?.flightNumber) setPlan({ ...defaultPlan(), ...saved, languages: saved.languages?.length ? saved.languages : ["fr"] });
    const audio = readAudioPrefs();
    setVolume(audio.volume);
    setMuted(audio.muted);
    setVoiceName(audio.voiceName);
    const refreshVoices = () => setVoices(listVoices("fr").map((v) => v.name));
    refreshVoices();
    window.speechSynthesis?.addEventListener("voiceschanged", refreshVoices);
    return () => window.speechSynthesis?.removeEventListener("voiceschanged", refreshVoices);
  }, []);

  useEffect(() => {
    savePlanPrefs(plan);
  }, [plan]);

  useEffect(() => {
    saveAudioPrefs({ volume, muted, voiceName });
  }, [volume, muted, voiceName]);

  useEffect(() => {
    void loadWeather(plan.originIcao, plan.destIcao);
  }, [plan.originIcao, plan.destIcao]);

  async function loadWeather(origin: string, dest: string) {
    try {
      const [a, b] = await Promise.all([
        fetch(`/api/metar?icao=${origin}`).then((r) => r.json()),
        fetch(`/api/metar?icao=${dest}`).then((r) => r.json()),
      ]);
      if (a.weather) setWeatherOrigin(a.weather as Weather);
      if (b.weather) setWeatherDest(b.weather as Weather);
    } catch {
      /* sample weather stays optional */
    }
  }

  function log(kind: CabinEvent["kind"], text: string) {
    setEvents((prev) => [...prev, { id: uid("evt"), at: Date.now(), kind, text }].slice(-80));
  }

  function ctx() {
    const hour = new Date().getHours();
    return {
      plan: planRef.current,
      hour,
      originWx: weatherRef.current.origin,
      destWx: weatherRef.current.dest,
      eteMinutes: planRef.current.eteMinutes,
      cruiseAltFt: planRef.current.cruiseAltFt,
    };
  }

  function enqueue(items: Announcement[]) {
    if (minimal) {
      items = items.filter((a) => a.lang === planRef.current.languages[0]).slice(0, 1);
    }
    queueRef.current.push(...items);
    setAnnouncements((prev) => [...prev, ...items]);
    void pump();
  }

  function pump() {
    if (speakingRef.current || pausedRef.current) return;
    const next = queueRef.current.find((a) => a.status === "queued");
    if (!next) {
      setSpeaking(null);
      setAmbienceLevel(0.035 * volumeRef.current);
      return;
    }
    speakingRef.current = true;
    next.status = "speaking";
    setSpeaking({ ...next });
    setAnnouncements((prev) => prev.map((a) => (a.id === next.id ? { ...a, status: "speaking" } : a)));
    setAmbienceLevel(0.008 * volumeRef.current);
    if (!mutedRef.current) playPaChime(volumeRef.current);
    const finish = () => {
      if (next.status !== "speaking") return;
      next.status = "done";
      speakingRef.current = false;
      setAnnouncements((prev) => prev.map((a) => (a.id === next.id ? { ...a, status: "done" } : a)));
      if (next.lang === "fr" || next.lang === planRef.current.languages[0]) {
        log("announcement", `${next.speaker === "captain" ? "Commandant" : "Cabine"} · ${PHASE_LABEL_FR[next.phase]}`);
      }
      pump();
    };
    window.setTimeout(() => {
      if (next.status !== "speaking") return;
      void speakLine({
        text: next.text,
        lang: next.lang,
        speaker: next.speaker,
        volume: volumeRef.current,
        rate: next.speaker === "captain" ? 0.96 : 1.02,
        voiceName: voiceRef.current,
        muted: mutedRef.current,
      }).then(finish);
    }, mutedRef.current ? 80 : 420);
  }

  function skipAnnouncement() {
    const current = queueRef.current.find((a) => a.status === "speaking");
    stopSpeech();
    if (!current) return;
    current.status = "done";
    speakingRef.current = false;
    setAnnouncements((prev) => prev.map((a) => (a.id === current.id ? { ...a, status: "done" } : a)));
    setSpeaking(null);
    pump();
  }

  function togglePause() {
    setPaused((prev) => {
      const next = !prev;
      pausedRef.current = next;
      if (next) pauseSpeech();
      else {
        resumeSpeech();
        if (!speakingRef.current) pump();
      }
      return next;
    });
  }

  function answerBell() {
    if (!callBellRef.current) return;
    log("crew", `${planRef.current.crewName} répond à la sonnette du siège ${callBellRef.current.seat}.`);
    setCallBell(null);
    callBellRef.current = null;
  }

  function enterPhase(next: PhaseId) {
    if (phaseRef.current === next) return;
    phaseRef.current = next;
    setPhase(next);
    log("phase", `Phase : ${PHASE_LABEL_FR[next]}`);
    if (next === "cruise") {
      setPassengers((p) => applyFlightStress(p, { turbulence: false, hardTaxi: false, serviceDone: false }));
    }
    if (next === "taxi_out") {
      setPassengers((p) => applyFlightStress(p, { turbulence: false, hardTaxi: true, serviceDone: false }));
    }
    enqueue(announcementsForPhase(next, ctx()));
    if (next === "cruise") serviceDone.current = true;
    if (next === "landing") landingArmed.current = true;
    if (next === "arrival") void endFlight();
  }

  async function endFlight() {
    if (finished) return;
    setRunning(false);
    setFinished(true);
    const report = landing ?? gradeLanding(lastVs.current || -180);
    setLanding(report);
    const pax = applyFlightStress(passengers, {
      turbulence: false,
      hardTaxi: false,
      serviceDone: serviceDone.current,
      landingFpm: report.verticalSpeedFpm,
    });
    setPassengers(pax);
    log("landing", report.feedback);
    if (report.applause) log("passenger", "Des applaudissements montent de la cabine.");
    log("passenger", passengerRemark(pax, "landing"));
    const sat = averageSatisfaction(pax);
    try {
      const res = await fetch("/api/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: planRef.current,
          satisfaction: sat,
          landingText: report.feedback,
          events: events.filter((e) => e.kind === "passenger" || e.kind === "landing").slice(-4).map((e) => e.text),
        }),
      });
      const data = (await res.json()) as { summary?: string };
      const text = data.summary || report.feedback;
      setSummary(text);
      pushHistory({
        id: uid("flt"),
        at: Date.now(),
        flight: `${planRef.current.airlineCode} ${planRef.current.flightNumber}`,
        route: `${planRef.current.originIcao} → ${planRef.current.destIcao}`,
        satisfaction: sat,
        landing: report.grade,
        summary: text,
      });
      setHistory(readHistory());
    } catch {
      setSummary(report.feedback);
    }
  }

  function startFlight() {
    setError("");
    stopSpeech();
    elapsedRef.current = 0;
    boardingStarted.current = Date.now();
    bellDone.current = false;
    pausedRef.current = false;
    setPaused(false);
    setCallBell(null);
    setServiceProgress(0);
    setBoardingLabel("Groupe 1");
    setCopied(false);
    phaseRef.current = "boarding";
    queueRef.current = [];
    speakingRef.current = false;
    announcedPoi.current = false;
    turbulenceDone.current = false;
    serviceDone.current = false;
    landingArmed.current = false;
    lastVs.current = 0;
    setRunning(true);
    setFinished(false);
    setPhase("boarding");
    setTrack([{ lat: plan.originLat, lon: plan.originLon }]);
    setSelectedPax(null);
    startCabinAmbience(0.035 * volumeRef.current);
    setAnnouncements([]);
    setEvents([]);
    setChat([]);
    setSpeaking(null);
    setLanding(null);
    setSummary(null);
    setMinimal(false);
    const pax = generatePassengers(plan, 54);
    setPassengers(pax);
    setTelemetry(mode === "demo" ? demoTelemetry(plan, 0) : emptyTelemetry(plan));
    log("system", mode === "demo" ? "Vol de démonstration démarré." : "En attente de la télémétrie MSFS 2024.");
    log("phase", "Phase : Embarquement");
    enqueue(announcementsForPhase("boarding", ctx()));
  }

  function jumpPhase(dir: -1 | 1) {
    const target = dir === 1 ? nextPhase(phaseRef.current) : prevPhase(phaseRef.current);
    if (!target) return;
    if (mode === "demo") {
      let acc = 0;
      for (const p of PHASE_ORDER) {
        if (p === target) break;
        acc += (demoDurationSeconds() && 0) + ({
          boarding: 48, doors: 12, pushback: 14, taxi_out: 26, takeoff: 16, climb: 32,
          cruise: 70, descent: 32, approach: 24, landing: 12, taxi_in: 20, arrival: 22,
        }[p]);
      }
      elapsedRef.current = acc + 0.2;
    }
    enterPhase(target);
  }

  useEffect(() => {
    if (!running || mode !== "demo") return;
    const id = window.setInterval(() => {
      if (pausedRef.current) return;
      elapsedRef.current += 0.25 * speed;
      const tel = demoTelemetry(planRef.current, elapsedRef.current);
      setTelemetry(tel);
      setTrack((prev) => {
        const last = prev[prev.length - 1];
        if (last && Math.abs(last.lat - tel.lat) < 0.01 && Math.abs(last.lon - tel.lon) < 0.01) return prev;
        return [...prev, { lat: tel.lat, lon: tel.lon }].slice(-240);
      });
      if (!tel.onGround) lastVs.current = tel.verticalSpeedFpm;
      const { phase: demoPhase } = phaseAtDemoTime(elapsedRef.current);
      if (demoPhase !== phaseRef.current) enterPhase(demoPhase);

      if (demoPhase === "cruise" && !turbulenceDone.current && elapsedRef.current > 0) {
        const cruiseStart = PHASE_ORDER.slice(0, PHASE_ORDER.indexOf("cruise")).reduce((s, p) => s + ({
          boarding: 48, doors: 12, pushback: 14, taxi_out: 26, takeoff: 16, climb: 32,
          cruise: 70, descent: 32, approach: 24, landing: 12, taxi_in: 20, arrival: 22,
        }[p]), 0);
        if (elapsedRef.current > cruiseStart + 28) {
          turbulenceDone.current = true;
          setPassengers((p) => applyFlightStress(p, { turbulence: true, hardTaxi: false, serviceDone: serviceDone.current }));
          log("passenger", passengerRemark(passengers, "turbulence"));
          enqueue(specialAnnouncement("turbulence", "cruise", ctx()));
        }
      }

      if ((demoPhase === "cruise" || demoPhase === "descent") && !announcedPoi.current) {
        const poi = POIS.find((p) => distanceNm(tel.lat, tel.lon, p.lat, p.lon) <= p.radiusNm);
        if (poi) {
          announcedPoi.current = true;
          enqueue(specialAnnouncement("poi", demoPhase, { ...ctx(), poiFr: poi.nameFr, poiEn: poi.name }));
        }
      }

      if (demoPhase === "landing" && tel.onGround && landingArmed.current) {
        landingArmed.current = false;
        setLanding(gradeLanding(tel.verticalSpeedFpm || -180));
      }

      const boardingElapsed = (Date.now() - boardingStarted.current) / 1000;
      const call = boardingCall(demoPhase, boardingElapsed);
      setBoardingLabel(call.label);
      const { phaseElapsed, phaseDuration } = phaseAtDemoTime(elapsedRef.current);
      setServiceProgress(serviceRatio(demoPhase, phaseElapsed, phaseDuration, serviceDone.current));

      if (demoPhase === "cruise" && !bellDone.current && !callBellRef.current) {
        const cruiseStart = PHASE_ORDER.slice(0, PHASE_ORDER.indexOf("cruise")).reduce((s, p) => s + ({
          boarding: 48, doors: 12, pushback: 14, taxi_out: 26, takeoff: 16, climb: 32,
          cruise: 70, descent: 32, approach: 24, landing: 12, taxi_in: 20, arrival: 22,
        }[p]), 0);
        if (elapsedRef.current > cruiseStart + 18) {
          bellDone.current = true;
          const pax = passengersRef.current[Math.floor(passengersRef.current.length * 0.4)];
          if (pax) {
            const bell = { seat: pax.seat, name: pax.name };
            callBellRef.current = bell;
            setCallBell(bell);
            log("passenger", `Sonnette au siège ${pax.seat} · ${pax.name}.`);
          }
        }
      }
    }, 250);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, mode, speed]);

  useEffect(() => {
    if (!running || mode !== "msfs") return;
    const id = window.setInterval(async () => {
      try {
        const res = await fetch("/api/telemetry");
        const data = (await res.json()) as { connected: boolean; telemetry: Telemetry | null };
        setMsfsConnected(Boolean(data.connected && data.telemetry));
        if (!data.telemetry) return;
        const tel = data.telemetry;
        setTelemetry(tel);
        setTrack((prev) => [...prev, { lat: tel.lat, lon: tel.lon }].slice(-240));
        if (!tel.onGround) lastVs.current = tel.verticalSpeedFpm;
        const detected = detectPhase(phaseRef.current, tel, planRef.current.cruiseAltFt);
        if (detected !== phaseRef.current) enterPhase(detected);
        if (phaseRef.current === "landing" && tel.onGround && landingArmed.current) {
          landingArmed.current = false;
          setLanding(gradeLanding(lastVs.current));
        }
        if ((phaseRef.current === "cruise" || phaseRef.current === "descent") && !announcedPoi.current) {
          const poi = POIS.find((p) => distanceNm(tel.lat, tel.lon, p.lat, p.lon) <= p.radiusNm);
          if (poi) {
            announcedPoi.current = true;
            enqueue(specialAnnouncement("poi", phaseRef.current, { ...ctx(), poiFr: poi.nameFr, poiEn: poi.name }));
          }
        }
        const boardingElapsed = (Date.now() - boardingStarted.current) / 1000;
        setBoardingLabel(boardingCall(phaseRef.current, boardingElapsed).label);
        setServiceProgress(serviceRatio(phaseRef.current, boardingElapsed, 70, serviceDone.current));
        if (phaseRef.current === "cruise" && !bellDone.current && !callBellRef.current) {
          bellDone.current = true;
          const pax = passengersRef.current[Math.floor(passengersRef.current.length * 0.4)];
          if (pax) {
            const bell = { seat: pax.seat, name: pax.name };
            callBellRef.current = bell;
            setCallBell(bell);
            log("passenger", `Sonnette au siège ${pax.seat} · ${pax.name}.`);
          }
        }
      } catch {
        setMsfsConnected(false);
      }
    }, 500);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, mode]);

  useEffect(() => {
    if (!running && !finished) return;
    const live: LiveState = {
      running,
      finished,
      mode,
      plan,
      phase,
      telemetry,
      passengers,
      announcements,
      events,
      chat,
      satisfaction,
      progress,
      distanceRemainingNm: remainingNm,
      eteRemainingMin: finished
        ? 0
          : telemetry.onGround && PHASE_ORDER.indexOf(phase) < PHASE_ORDER.indexOf("takeoff")
          ? plan.eteMinutes + plan.delayMin
          : Math.max(0, Math.round(plan.eteMinutes * (remainingNm / Math.max(1, distanceNm(plan.originLat, plan.originLon, plan.destLat, plan.destLon))))),
      landing,
      summary,
      weatherOrigin,
      weatherDest,
      track,
      paused,
      muted,
      serviceProgress,
      boardingLabel,
      callBell,
      updatedAt: Date.now(),
    };
    saveLive(live);
  }, [running, finished, mode, plan, phase, telemetry, passengers, announcements, events, chat, satisfaction, progress, remainingNm, landing, summary, weatherOrigin, weatherDest, track, paused, muted, serviceProgress, boardingLabel, callBell]);

  async function importSimbrief() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/simbrief?username=${encodeURIComponent(simbriefUser.trim())}`);
      const data = (await res.json()) as { plan?: FlightPlan; error?: string };
      if (!res.ok || !data.plan) {
        setError(data.error || "Import SimBrief impossible.");
        return;
      }
      setPlan({
        ...data.plan,
        captainName: plan.captainName,
        crewName: plan.crewName,
        languages: plan.languages,
        services: plan.services,
        scenario: plan.scenario,
      });
    } catch {
      setError("Import SimBrief impossible.");
    } finally {
      setBusy(false);
    }
  }

  function applyAirport(which: "origin" | "dest", icao: string) {
    const apt = airportOrFallback(icao);
    if (which === "origin") {
      setPlan((p) => ({ ...p, originIcao: apt.icao, originCity: apt.cityFr, originLat: apt.lat, originLon: apt.lon, source: "manual" }));
    } else {
      setPlan((p) => ({ ...p, destIcao: apt.icao, destCity: apt.cityFr, destLat: apt.lat, destLon: apt.lon, source: "manual" }));
    }
  }

  async function sendChat(spoken?: string) {
    const message = (spoken ?? draft).trim();
    if (!message || !running) return;
    setDraft("");
    setChat((c) => [...c, { id: uid("chat"), role: "captain", text: message, at: Date.now() }]);
    const phaseNow = phaseRef.current;
    let action = localCrewReply(message, plan, phaseNow);
    try {
      const res = await fetch("/api/crew", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, plan, phase: phaseNow }),
      });
      const data = (await res.json()) as { action?: typeof action };
      if (data.action) action = data.action;
    } catch {
      /* local reply already prepared */
    }
    if (action.type === "reply" && phaseRef.current !== phaseNow) {
      action = localCrewReply(message, plan, phaseRef.current);
    }
    setChat((c) => [...c, { id: uid("chat"), role: "crew", text: action.text, at: Date.now() }]);
    void speakLine({ text: action.text, lang: "fr", speaker: "crew", volume: volumeRef.current, voiceName: voiceRef.current, muted: mutedRef.current });
    log("crew", action.text);
    if (action.type === "announce") {
      if (action.key === "passenger") {
        enqueue(passengerAnnouncement(action.pa || message, phase, plan));
      } else if (action.key === "delay" || action.key === "turbulence" || action.key === "service") {
        enqueue(specialAnnouncement(action.key, phase, ctx()));
      }
      if (action.key === "service") {
        serviceDone.current = true;
        setPassengers((p) => applyFlightStress(p, { turbulence: false, hardTaxi: false, serviceDone: true }));
      }
      if (action.key === "turbulence") {
        setPassengers((p) => applyFlightStress(p, { turbulence: true, hardTaxi: false, serviceDone: serviceDone.current }));
      }
    }
    if (includesBell(message)) answerBell();
    if (action.type === "cancel") {
      queueRef.current = queueRef.current.map((a) =>
        a.status === "queued" && a.title.toLowerCase().includes("service") ? { ...a, status: "cancelled" } : a,
      );
      setAnnouncements((prev) =>
        prev.map((a) => (a.status === "queued" && a.title.toLowerCase().includes("service") ? { ...a, status: "cancelled" } : a)),
      );
    }
    if (message.toLowerCase().includes("minimal") || message.toLowerCase().includes("discret")) setMinimal(true);
  }

  function includesBell(message: string) {
    const text = message.toLowerCase();
    return text.includes("sonnette") || text.includes("appel") || text.includes("call bell");
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (!running) return;
      if (event.code === "Space") {
        event.preventDefault();
        togglePause();
      }
      if (event.key === "m" || event.key === "M") setMuted((v) => !v);
      if (event.key === "s" || event.key === "S") skipAnnouncement();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  function applyPreset(code: string, flightNumber: string) {
    const preset = AIRLINES.find((a) => a.code === code && a.flightNumber === flightNumber);
    if (!preset) return;
    const origin = airportOrFallback(preset.origin);
    const dest = airportOrFallback(preset.dest);
    const nm = distanceNm(origin.lat, origin.lon, dest.lat, dest.lon);
    setWeatherDest(null);
    setWeatherOrigin(null);
    setPlan((p) => ({
      ...p,
      airline: preset.name,
      airlineCode: preset.code,
      aircraft: preset.aircraft,
      flightNumber: preset.flightNumber,
      originIcao: origin.icao,
      originCity: origin.cityFr,
      originLat: origin.lat,
      originLon: origin.lon,
      destIcao: dest.icao,
      destCity: dest.cityFr,
      destLat: dest.lat,
      destLon: dest.lon,
      cruiseAltFt: nm > 1800 ? 37000 : nm > 350 ? 34000 : 24000,
      eteMinutes: Math.max(35, Math.round((nm / 420) * 60) + 20),
      source: "manual",
    }));
  }

  function startListen() {
    const Speech = (window as unknown as { SpeechRecognition?: new () => {
      lang: string;
      interimResults: boolean;
      onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    }; webkitSpeechRecognition?: new () => {
      lang: string;
      interimResults: boolean;
      onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    } }).SpeechRecognition
      || (window as unknown as { webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      } }).webkitSpeechRecognition;
    if (!Speech) {
      setError("La reconnaissance vocale n'est pas disponible dans ce navigateur. Utilisez le champ texte.");
      return;
    }
    const rec = new Speech();
    rec.lang = "fr-FR";
    rec.interimResults = false;
    rec.onresult = (event) => {
      const said = event.results[0]?.[0]?.transcript?.trim();
      if (said) void sendChat(said);
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  }

  function stopListen() {
    recognitionRef.current?.stop();
    setListening(false);
  }

  function toggleLang(lang: AnnouncementLang) {
    setPlan((p) => {
      const has = p.languages.includes(lang);
      const languages = has ? p.languages.filter((l) => l !== lang) : [...p.languages, lang].slice(0, 3);
      return { ...p, languages: languages.length ? languages : ["fr"] };
    });
  }

  const showLive = running || finished;
  const selected = passengers.find((p) => p.id === selectedPax) || null;

  return (
    <main className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">S</span>
          <div>
            <strong>SKYCONTROL</strong>
            <span>Console cabine</span>
          </div>
        </div>
        <nav className="nav">
          <a href="/">Accueil</a>
          <a href="/boarding" target="_blank" rel="noreferrer">Porte</a>
          <a href="/ife" target="_blank" rel="noreferrer">IFE</a>
          <a href="/companion" target="_blank" rel="noreferrer">Mobile</a>
        </nav>
      </header>

      {!showLive ? (
        <section className="grid prep">
          <div className="panel">
            <h2>Préparer le vol</h2>
            <div className="presets">
              {AIRLINES.map((a) => (
                <button key={`${a.code}${a.flightNumber}`} className={plan.airlineCode === a.code && plan.flightNumber === a.flightNumber ? "primary" : "chip"} type="button" onClick={() => applyPreset(a.code, a.flightNumber)}>
                  {a.code} {a.flightNumber} · {a.dest}
                </button>
              ))}
            </div>
            <div className="row">
              <label>Compagnie<input value={plan.airline} onChange={(e) => setPlan({ ...plan, airline: e.target.value })} /></label>
              <label>Code<input value={plan.airlineCode} onChange={(e) => setPlan({ ...plan, airlineCode: e.target.value.toUpperCase() })} /></label>
              <label>Numéro de vol<input value={plan.flightNumber} onChange={(e) => setPlan({ ...plan, flightNumber: e.target.value })} /></label>
              <label>Appareil<input value={plan.aircraft} onChange={(e) => setPlan({ ...plan, aircraft: e.target.value })} /></label>
              <label>Départ
                <select value={plan.originIcao} onChange={(e) => applyAirport("origin", e.target.value)}>
                  {Object.values(AIRPORTS).map((a) => <option key={a.icao} value={a.icao}>{a.icao} · {a.cityFr}</option>)}
                </select>
              </label>
              <label>Arrivée
                <select value={plan.destIcao} onChange={(e) => applyAirport("dest", e.target.value)}>
                  {Object.values(AIRPORTS).map((a) => <option key={a.icao} value={a.icao}>{a.icao} · {a.cityFr}</option>)}
                </select>
              </label>
              <label>Commandant<input value={plan.captainName} onChange={(e) => setPlan({ ...plan, captainName: e.target.value })} /></label>
              <label>Chef de cabine<input value={plan.crewName} onChange={(e) => setPlan({ ...plan, crewName: e.target.value })} /></label>
              <label>Porte<input value={plan.gate} onChange={(e) => setPlan({ ...plan, gate: e.target.value.toUpperCase() })} /></label>
              <label>Retard (min)<input type="number" min={0} max={180} value={plan.delayMin} onChange={(e) => setPlan({ ...plan, delayMin: Number(e.target.value) || 0 })} /></label>
            </div>
            <div style={{ marginTop: 12 }}>
              <span className="muted">Langues d&apos;annonce (3 max)</span>
              <div className="checks">
                {LANGS.map((l) => (
                  <button key={l.id} className="chip" type="button" onClick={() => toggleLang(l.id)} style={{ opacity: plan.languages.includes(l.id) ? 1 : 0.45 }}>
                    {l.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="checks">
              <label><input type="checkbox" checked={plan.services.meal} onChange={(e) => setPlan({ ...plan, services: { ...plan.services, meal: e.target.checked } })} /> Repas</label>
              <label><input type="checkbox" checked={plan.services.drinks} onChange={(e) => setPlan({ ...plan, services: { ...plan.services, drinks: e.target.checked } })} /> Boissons</label>
              <label><input type="checkbox" checked={plan.services.snacks} onChange={(e) => setPlan({ ...plan, services: { ...plan.services, snacks: e.target.checked } })} /> Collation</label>
            </div>
            <label style={{ marginTop: 12 }}>Consigne de scénario
              <textarea value={plan.scenario} onChange={(e) => setPlan({ ...plan, scenario: e.target.value })} placeholder="Ex. vol de nuit, accueil chaleureux, annonces courtes." />
            </label>
            <div className="controls">
              <button className={mode === "demo" ? "primary" : "ghost"} type="button" onClick={() => setMode("demo")}>Démo</button>
              <button className={mode === "msfs" ? "primary" : "ghost"} type="button" onClick={() => setMode("msfs")}>MSFS 2024</button>
              <label style={{ flexDirection: "row", alignItems: "center" }}>Vitesse démo
                <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
                  <option value={1}>1×</option>
                  <option value={2}>2×</option>
                  <option value={4}>4×</option>
                </select>
              </label>
              <button className="primary" type="button" onClick={startFlight}>Commencer le vol</button>
            </div>
          </div>

          <div className="grid">
            <div className="panel">
              <h3>SimBrief</h3>
              <p className="muted">Importe le dernier OFP. Aucune clé n&apos;est requise.</p>
              <label>Utilisateur ou Pilot ID
                <input value={simbriefUser} onChange={(e) => setSimbriefUser(e.target.value)} placeholder="votre_alias" />
              </label>
              <div className="controls">
                <button className="ghost" type="button" disabled={busy || !simbriefUser.trim()} onClick={() => void importSimbrief()}>
                  {busy ? "Import…" : "Importer le plan"}
                </button>
              </div>
              {error ? <p className="error">{error}</p> : null}
              <p className="muted" style={{ marginTop: 12 }}>
                {plan.originCity} → {plan.destCity} · {formatMinutes(plan.eteMinutes)} · FL{Math.round(plan.cruiseAltFt / 100)}
              </p>
              {weatherDest ? <p className="muted">{weatherDest.summaryFr}</p> : null}
            </div>
            <div className="panel">
              <h3>Vols récents</h3>
              <div className="history">
                {history.length === 0 ? <p className="muted">Aucun vol terminé pour l&apos;instant.</p> : history.map((h) => (
                  <article key={h.id}>
                    <b>{h.flight}</b> · {h.route} · satisfaction {h.satisfaction} · {h.landing}
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : (
        <>
        {finished ? (
          <section className="debrief">
            <p className="eyebrow">Débrief de vol</p>
            <h2>{plan.airlineCode} {plan.flightNumber} · {plan.originCity} → {plan.destCity}</h2>
            <div className="scoreline">
              <div><b>{satisfaction}</b><div className="muted">Satisfaction</div></div>
              <div><b>{landing?.grade || "—"}</b><div className="muted">Toucher {landing ? `${Math.round(Math.abs(landing.verticalSpeedFpm))} ft/min` : ""}</div></div>
              <div><b>{passengers.filter((p) => p.connecting).length}</b><div className="muted">Correspondances</div></div>
            </div>
            <p>{landing?.feedback}</p>
            <p className="muted">{summary}</p>
            <div className="scoreline">
              <div><b>{serviceProgress}%</b><div className="muted">Service</div></div>
              <div><b>{passengers.filter((p) => p.mood === "anxieux" || p.mood === "inquiet").length}</b><div className="muted">Encore inquiets</div></div>
              <div><b>{announcements.filter((a) => a.status === "done").length}</b><div className="muted">Annonces diffusées</div></div>
            </div>
            <div className="controls">
              <button className="primary" type="button" onClick={() => {
                const text = [
                  `${plan.airlineCode} ${plan.flightNumber} ${plan.originCity} → ${plan.destCity}`,
                  `Satisfaction ${satisfaction}/100`,
                  landing?.feedback || "",
                  summary || "",
                ].join("\n");
                void navigator.clipboard?.writeText(text).then(() => setCopied(true));
              }}>{copied ? "Débrief copié" : "Copier le débrief"}</button>
            </div>
            <div className="history">
              {events.filter((e) => e.kind === "passenger" || e.kind === "landing" || e.kind === "crew").slice(-6).map((e) => (
                <article key={e.id}>{e.text}</article>
              ))}
            </div>
          </section>
        ) : null}
        <section className="grid live">
          <aside className="panel">
            <h2>{plan.airlineCode} {plan.flightNumber}</h2>
            <p className="muted">{plan.originCity} → {plan.destCity}</p>
            <div className="kpis">
              <div className="kpi"><b>{Math.round(telemetry.altitudeFt)}</b><span>Altitude ft</span></div>
              <div className="kpi"><b>{Math.round(telemetry.groundSpeedKt)}</b><span>Vitesse kt</span></div>
              <div className="kpi"><b>{Math.round(remainingNm)}</b><span>NM restants</span></div>
              <div className="kpi"><b>{satisfaction}</b><span>Satisfaction</span></div>
            </div>
            <div className="phases">
              {PHASE_ORDER.map((p) => (
                <span key={p} className={`phase ${p === phase ? "on" : PHASE_ORDER.indexOf(p) < PHASE_ORDER.indexOf(phase) ? "done" : ""}`}>
                  {PHASE_LABEL_FR[p]}
                </span>
              ))}
            </div>
            <p className="muted">
              {mode === "msfs" ? (msfsConnected ? "MSFS connecté" : "En attente du pont MSFS") : `Démo ${speed}×`}
              {" · "}{Math.round(progress * 100)}%
            </p>
            <div className="bar" style={{ marginTop: 8 }}><i style={{ width: `${Math.round(progress * 100)}%` }} /></div>
            <p className="muted">{boardingLabel}{paused ? " · en pause" : ""}{muted ? " · muet" : ""}</p>
            <div className="service-line">
              <span>Service cabine</span>
              <b>{serviceProgress}%</b>
            </div>
            <div className="bar"><i style={{ width: `${serviceProgress}%` }} /></div>
            {callBell ? (
              <div className="bell">
                <b>Sonnette {callBell.seat}</b>
                <span>{callBell.name}</span>
                <button className="primary" type="button" onClick={answerBell}>Répondre</button>
              </div>
            ) : null}
            <div className="controls">
              <button className="ghost" type="button" onClick={togglePause} disabled={finished}>{paused ? "Reprendre" : "Pause"}</button>
              <button className="ghost" type="button" onClick={() => setMuted((v) => !v)}>{muted ? "Son" : "Muet"}</button>
              <button className="ghost" type="button" onClick={skipAnnouncement} disabled={finished}>Passer</button>
              <button className="ghost" type="button" onClick={() => jumpPhase(-1)}>Phase −</button>
              <button className="ghost" type="button" onClick={() => jumpPhase(1)}>Phase +</button>
              <button className="ghost" type="button" onClick={() => {
                setRunning(false);
                setFinished(false);
                setSpeaking(null);
                queueRef.current = [];
                speakingRef.current = false;
                stopSpeech();
                stopCabinAmbience();
                setPaused(false);
                setCallBell(null);
                clearLive();
              }}>Nouveau vol</button>
            </div>
            {!finished && landing ? <p style={{ marginTop: 12 }}>{landing.feedback}</p> : null}
          </aside>

          <section className="panel">
            <h2>Annonces cabine</h2>
            <div className="audio-deck">
              <label>Volume
                <input type="range" min={0} max={1} step={0.05} value={volume} onChange={(e) => setVolume(Number(e.target.value))} />
              </label>
              <label>Voix
                <select value={voiceName} onChange={(e) => setVoiceName(e.target.value)}>
                  <option value="">Voix du navigateur</option>
                  {voices.map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
              </label>
              <p className="muted">Espace : pause · M : muet · S : passer l&apos;annonce</p>
            </div>
            <div className="now">
              {speaking ? (
                <>
                  <small>{speaking.speaker === "captain" ? "COMMANDANT" : "CABINE"} · {speaking.lang.toUpperCase()} · {announcementStatusFr(speaking.status)}</small>
                  <p>{speaking.text}</p>
                </>
              ) : (
                <p className="muted">{finished ? "Vol terminé." : paused ? "Annonces en pause." : "En attente de la prochaine annonce…"}</p>
              )}
            </div>
            <div className="transcript">
              {announcements.filter((a) => a.status !== "cancelled").map((a) => (
                <article key={a.id} className={`bubble ${a.speaker}`}>
                  <small>{a.title} · {a.lang.toUpperCase()} · {announcementStatusFr(a.status)}</small>
                  <div>{a.text}</div>
                </article>
              ))}
            </div>
          </section>

          <aside className="panel">
            <h3>Parler à l&apos;équipage</h3>
            <div className="chat">
              {chat.map((m) => (
                <div key={m.id} className={`bubble ${m.role}`}>
                  <small>{m.role === "captain" ? "Vous" : plan.crewName}</small>
                  <div>{m.text}</div>
                </div>
              ))}
            </div>
            <button
              className={`ptt ${listening ? "hot" : ""}`}
              type="button"
              disabled={!running}
              onMouseDown={startListen}
              onMouseUp={stopListen}
              onMouseLeave={() => listening && stopListen()}
              onTouchStart={(e) => { e.preventDefault(); startListen(); }}
              onTouchEnd={(e) => { e.preventDefault(); stopListen(); }}
            >
              {listening ? "Je vous écoute…" : "Maintenir pour parler"}
            </button>
            <form className="composer" onSubmit={(e) => { e.preventDefault(); void sendChat(); }}>
              <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ex. annonce les turbulences" disabled={!running} />
              <button className="primary" type="submit" disabled={!running}>Envoyer</button>
            </form>
            {error ? <p className="error">{error}</p> : null}
            <h3 style={{ marginTop: 16 }}>Plan cabine</h3>
            <SeatMap passengers={passengers} selectedId={selectedPax} onSelect={setSelectedPax} callSeat={callBell?.seat || null} />
            {selected ? (
              <div className="pax-detail">
                <b>{selected.name}</b> · {selected.seat} · {selected.cabin}
                <div className="muted">{selected.nationality}, {selected.age} ans · peur {selected.fear}/100</div>
                <div>{selected.mood} · {selected.satisfaction}/100</div>
                <div className="muted">{selected.reaction}</div>
              </div>
            ) : (
              <p className="muted">Touchez un siège pour lire la fiche passager.</p>
            )}
          </aside>
        </section>
        </>
      )}
    </main>
  );
}
