"use client";

import { useEffect, useState } from "react";
import { readLive } from "@/lib/liveStore";
import type { LiveState } from "@/lib/types";

function project(lat: number, lon: number, live: LiveState) {
  const latSpan = Math.max(1.4, Math.abs(live.plan.destLat - live.plan.originLat));
  const lonSpan = Math.max(1.4, Math.abs(live.plan.destLon - live.plan.originLon));
  const padLat = latSpan * 0.28;
  const padLon = lonSpan * 0.28;
  const minLat = Math.min(live.plan.originLat, live.plan.destLat) - padLat;
  const maxLat = Math.max(live.plan.originLat, live.plan.destLat) + padLat;
  const minLon = Math.min(live.plan.originLon, live.plan.destLon) - padLon;
  const maxLon = Math.max(live.plan.originLon, live.plan.destLon) + padLon;
  const x = 10 + ((lon - minLon) / Math.max(0.1, maxLon - minLon)) * 80;
  const y = 12 + (1 - (lat - minLat) / Math.max(0.1, maxLat - minLat)) * 76;
  return { x, y };
}

function lastCaption(live: LiveState): string {
  const preferred = live.plan.languages[0] || "fr";
  const done = live.announcements.filter((a) => a.status === "done");
  const match = [...done].reverse().find((a) => a.lang === preferred) || done[done.length - 1];
  return match?.text || "La carte suit le vol en cours.";
}

export default function IfePage() {
  const [live, setLive] = useState<LiveState | null>(null);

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
  const points = active && live
    ? {
        origin: project(live.plan.originLat, live.plan.originLon, live),
        dest: project(live.plan.destLat, live.plan.destLon, live),
        plane: project(live.telemetry.lat, live.telemetry.lon, live),
      }
    : null;

  return (
    <main className="ife">
      <div className="topbar">
        <div className="brand">
          <strong>SKYCONTROL IFE</strong>
          <span>{active && live ? `${live.plan.originCity} → ${live.plan.destCity}` : "Carte de vol"}</span>
        </div>
        <div className="muted">
          {active && live
            ? `${Math.round(live.telemetry.altitudeFt)} ft · ${Math.round(live.telemetry.groundSpeedKt)} kt · ${Math.round(live.distanceRemainingNm)} NM`
            : "Démarrez un vol"}
        </div>
      </div>
      <div className="map map-stage">
        {points && live ? (
          <>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none">
              <line x1={points.origin.x} y1={points.origin.y} x2={points.dest.x} y2={points.dest.y} stroke="#d4b483" strokeWidth="0.45" />
            </svg>
            <span className="pin origin" style={{ left: `${points.origin.x}%`, top: `${points.origin.y}%` }}>{live.plan.originIcao}</span>
            <span className="pin dest" style={{ left: `${points.dest.x}%`, top: `${points.dest.y}%` }}>{live.plan.destIcao}</span>
            <span className="pin plane" style={{ left: `${Math.min(94, points.plane.x + 4.6)}%`, top: `${points.plane.y}%` }}>✈</span>
          </>
        ) : (
          <p className="muted map-empty">En attente du vol.</p>
        )}
      </div>
      <p className="muted" style={{ marginTop: 12 }}>
        {active && live ? lastCaption(live) : "Aucun vol en cours."}
      </p>
    </main>
  );
}
