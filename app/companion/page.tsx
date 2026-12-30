"use client";

import { useEffect, useState } from "react";
import { PHASE_LABEL_FR } from "@/lib/phases";
import { readLive } from "@/lib/liveStore";
import type { LiveState } from "@/lib/types";

export default function CompanionPage() {
  const [live, setLive] = useState<LiveState | null>(null);

  useEffect(() => {
    const sync = () => setLive(readLive());
    sync();
    const id = window.setInterval(sync, 500);
    window.addEventListener("skycontrol-live", sync);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("skycontrol-live", sync);
    };
  }, []);

  const active = Boolean(live && (live.running || live.finished));
  const preferred = live?.plan.languages[0] || "fr";
  const spoken = live?.announcements.filter((a) => a.status === "done" || a.status === "speaking") || [];
  const last = [...spoken].reverse().find((a) => a.lang === preferred) || spoken[spoken.length - 1];

  return (
    <main className="companion">
      <div className="brand">
        <span className="brand-mark">S</span>
        <div>
          <strong>SKYCONTROL</strong>
          <span>Compagnon de vol</span>
        </div>
      </div>
      {!active || !live ? (
        <section className="panel" style={{ marginTop: 16 }}>
          <h2>Aucun vol en cours</h2>
          <p className="muted">Démarrez un vol dans la console, puis gardez cette page ouverte sur le téléphone.</p>
        </section>
      ) : (
        <>
          <section className="companion-hero">
            <h2>{live.plan.airlineCode} {live.plan.flightNumber}</h2>
            <p>{live.plan.originCity} → {live.plan.destCity}</p>
            <p className="muted">{PHASE_LABEL_FR[live.phase]} · porte {live.plan.gate}</p>
            <div className="kpis">
              <div className="kpi"><b>{Math.round(live.telemetry.altitudeFt)}</b><span>ft</span></div>
              <div className="kpi"><b>{Math.round(live.telemetry.heading)}°</b><span>cap</span></div>
              <div className="kpi"><b>{live.satisfaction}</b><span>satisfaction</span></div>
              <div className="kpi"><b>{Math.round(live.eteRemainingMin)}</b><span>min</span></div>
            </div>
            <p className="muted">{live.boardingLabel || PHASE_LABEL_FR[live.phase]} · service {live.serviceProgress ?? 0}%</p>
          </section>
          <section className="panel">
            <h3>Dernière annonce</h3>
            <p>{last?.text || "En attente de la première annonce."}</p>
          </section>
          <section className="panel">
            <h3>Cabine</h3>
            <p className="muted">{live.passengers.filter((p) => p.mood === "anxieux" || p.mood === "inquiet").length} passagers inquiets</p>
            {live.callBell ? <p>Sonnette {live.callBell.seat} · {live.callBell.name}</p> : <p className="muted">Aucune sonnette en cours.</p>}
            <p>{live.summary || live.landing?.feedback || "Le débrief apparaîtra à l'arrivée."}</p>
          </section>
        </>
      )}
    </main>
  );
}
