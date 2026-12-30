"use client";

import { useEffect, useState } from "react";
import { PHASE_LABEL_FR } from "@/lib/phases";
import { readLive } from "@/lib/liveStore";
import type { LiveState } from "@/lib/types";

const STYLES = [
  { id: "night", label: "Nuit" },
  { id: "amber", label: "Ambre" },
  { id: "light", label: "Clair" },
] as const;

export default function BoardingPage() {
  const [live, setLive] = useState<LiveState | null>(null);
  const [style, setStyle] = useState<(typeof STYLES)[number]["id"]>("night");
  const [now, setNow] = useState("");

  useEffect(() => {
    const sync = () => setLive(readLive());
    const tick = () => setNow(new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }));
    sync();
    tick();
    const id = window.setInterval(() => { sync(); tick(); }, 500);
    window.addEventListener("skycontrol-live", sync);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("skycontrol-live", sync);
    };
  }, []);

  const active = Boolean(live && (live.running || live.finished));
  const plan = active ? live?.plan : null;
  const status = !active
    ? "COMPTOIR FERMÉ"
    : live?.finished || live?.phase === "arrival"
      ? "ARRIVÉ"
      : live?.phase === "boarding"
        ? "EMBARQUEMENT"
        : live?.phase === "doors" || live?.phase === "pushback" || live?.phase === "taxi_out"
          ? "À LA PORTE"
          : "EN VOL";

  return (
    <main className={`board ${style}`}>
      <div className="board-shell">
        <div className="style-switch">
          {STYLES.map((item) => (
            <button key={item.id} className={style === item.id ? "primary" : "ghost"} type="button" onClick={() => setStyle(item.id)}>
              {item.label}
            </button>
          ))}
          <button className="ghost" type="button" onClick={() => void document.documentElement.requestFullscreen?.()}>
            Plein écran
          </button>
        </div>
        <div className="board-card">
          <div className="muted">{plan ? plan.airline.toUpperCase() : "SKYCONTROL"} · PORTE {plan?.gate || "—"}</div>
          <h1>{plan ? `${plan.airlineCode} ${plan.flightNumber}` : "—"}</h1>
          <div className="dest">{plan ? plan.destCity : "En attente du vol"}</div>
          <p>{plan ? `${plan.originCity} → ${plan.destCity} · ${plan.aircraft}` : "Démarrez un vol dans la console SkyControl."}</p>
          {plan && plan.delayMin > 0 ? <p className="delay-banner">Retard estimé · {plan.delayMin} min</p> : null}
          <div className="board-meta">
            <div><span>STATUT</span><b>{status}</b></div>
            <div><span>APPEL</span><b>{active && live ? live.boardingLabel || status : "—"}</b></div>
            <div><span>HEURE</span><b>{now || "—"}</b></div>
            <div><span>RETARD</span><b>{plan ? `${plan.delayMin} min` : "—"}</b></div>
          </div>
          <p className="muted" style={{ marginTop: 18 }}>{active && live ? PHASE_LABEL_FR[live.phase] : "Hors ligne"}</p>
          <p>{active ? live?.weatherDest?.summaryFr || "" : ""}</p>
        </div>
      </div>
    </main>
  );
}
