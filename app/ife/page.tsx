"use client";

import { useEffect, useState } from "react";
import { WorldMap } from "@/components/WorldMap";
import { readLive } from "@/lib/liveStore";
import type { LiveState } from "@/lib/types";

function lastCaption(live: LiveState): string {
  const preferred = live.plan.languages[0] || "fr";
  const done = live.announcements.filter((a) => a.status === "done");
  const match = [...done].reverse().find((a) => a.lang === preferred) || done[done.length - 1];
  return match?.text || "La carte suit le vol en cours.";
}

export default function IfePage() {
  const [live, setLive] = useState<LiveState | null>(null);
  const [follow, setFollow] = useState(false);

  useEffect(() => {
    const sync = () => setLive(readLive());
    sync();
    const id = window.setInterval(sync, 400);
    window.addEventListener("skycontrol-live", sync);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("skycontrol-live", sync);
    };
  }, []);

  const active = Boolean(live && (live.running || live.finished));

  return (
    <main className="ife">
      <header className="ife-hud">
        <div className="brand">
          <strong>SKYCONTROL IFE</strong>
          <span>{active && live ? `${live.plan.originCity} → ${live.plan.destCity}` : "Carte de vol"}</span>
        </div>
        <div className="ticker">
          {active && live ? (
            <>
              <span>{Math.round(live.telemetry.altitudeFt)} ft</span>
              <span>{Math.round(live.telemetry.groundSpeedKt)} kt</span>
              <span>{Math.round(live.distanceRemainingNm)} NM</span>
              <span>{Math.round(live.eteRemainingMin)} min</span>
              <span>{live.weatherDest?.tempC != null ? `${Math.round(live.weatherDest.tempC)}°` : "—"}</span>
            </>
          ) : (
            <span>Démarrez un vol</span>
          )}
        </div>
        <button className="ghost" type="button" onClick={() => setFollow((v) => !v)}>{follow ? "Vue route" : "Suivre l'avion"}</button>
      </header>
      <div className="map-stage">
        {active && live ? (
          <WorldMap
            origin={{ lat: live.plan.originLat, lon: live.plan.originLon }}
            dest={{ lat: live.plan.destLat, lon: live.plan.destLon }}
            plane={{ lat: live.telemetry.lat, lon: live.telemetry.lon }}
            track={live.track || []}
            follow={follow}
            originLabel={live.plan.originIcao}
            destLabel={live.plan.destIcao}
          />
        ) : (
          <p className="map-empty">En attente du vol.</p>
        )}
      </div>
      <p className="ife-caption">{active && live ? lastCaption(live) : "Aucun vol en cours."}</p>
    </main>
  );
}
