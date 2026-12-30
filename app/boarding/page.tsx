"use client";

import { useEffect, useState } from "react";
import { PHASE_LABEL_FR } from "@/lib/phases";
import { readLive } from "@/lib/liveStore";
import type { LiveState } from "@/lib/types";

export default function BoardingPage() {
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
  const plan = active ? live?.plan : null;
  return (
    <main className="board">
      <div className="board-card">
        <div className="muted">SKYCONTROL · PORTE D&apos;EMBARQUEMENT</div>
        <h1>{plan ? `${plan.airlineCode} ${plan.flightNumber}` : "—"}</h1>
        <div className="dest">{plan ? plan.destCity : "En attente du vol"}</div>
        <p>{plan ? `${plan.originCity} → ${plan.destCity} · ${plan.aircraft}` : "Démarrez un vol dans SkyControl Cabin."}</p>
        <p className="muted">{active && live ? PHASE_LABEL_FR[live.phase] : "Hors ligne"}</p>
        <p>{active ? live?.weatherDest?.summaryFr || "" : ""}</p>
        <p style={{ marginTop: 24, fontSize: 22 }}>
          {!active ? "COMPTOIR FERMÉ" : live?.phase === "boarding" ? "EMBARQUEMENT EN COURS" : live?.finished ? "VOL TERMINÉ" : "VOL EN COURS"}
        </p>
      </div>
    </main>
  );
}
