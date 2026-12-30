"use client";

import { useEffect, useState } from "react";
import { WorldMap } from "@/components/WorldMap";
import { readLive } from "@/lib/liveStore";
import type { LiveState } from "@/lib/types";

function lastCaption(live: LiveState): { title: string; text: string } {
  const preferred = live.plan.languages[0] || "fr";
  const liveOnes = live.announcements.filter((a) => a.status === "done" || a.status === "speaking");
  const match = [...liveOnes].reverse().find((a) => a.lang === preferred) || liveOnes[liveOnes.length - 1];
  const text = match?.text || "La carte suit le vol en cours.";
  return {
    title: match?.title || "Carte de vol",
    text: text.length > 168 ? `${text.slice(0, 165)}…` : text,
  };
}

function etaClock(minutes: number): string {
  const at = new Date(Date.now() + Math.max(0, minutes) * 60_000);
  return at.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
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
  const caption = active && live ? lastCaption(live) : null;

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
              <span>Cap {Math.round(live.telemetry.heading)}°</span>
              <span>{Math.round(live.distanceRemainingNm)} NM</span>
              <span>{Math.round(live.eteRemainingMin)} min</span>
              <span>ETA {live.finished ? "—" : etaClock(live.eteRemainingMin)}</span>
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
            heading={live.telemetry.heading}
            originLabel={`${live.plan.originIcao} · ${live.plan.originCity}`}
            destLabel={`${live.plan.destIcao} · ${live.plan.destCity}`}
          />
        ) : (
          <p className="map-empty">En attente du vol.</p>
        )}
      </div>
      <div className="ife-caption">
        {caption ? (
          <>
            <small>{caption.title}</small>
            <p>{caption.text}</p>
          </>
        ) : (
          <p>Aucun vol en cours.</p>
        )}
      </div>
    </main>
  );
}
