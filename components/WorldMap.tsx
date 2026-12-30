"use client";

import { useEffect, useRef } from "react";

type Point = { lat: number; lon: number };

type LandFile = { polygons: number[][][] };

let landCache: LandFile | null = null;

async function loadLand(): Promise<LandFile> {
  if (landCache) return landCache;
  const res = await fetch("/world-land.json");
  landCache = (await res.json()) as LandFile;
  return landCache;
}

function project(lat: number, lon: number, w: number, h: number, view: { minLat: number; maxLat: number; minLon: number; maxLon: number }) {
  const x = ((lon - view.minLon) / Math.max(0.2, view.maxLon - view.minLon)) * w;
  const y = (1 - (lat - view.minLat) / Math.max(0.2, view.maxLat - view.minLat)) * h;
  return { x, y };
}

function viewFor(points: Point[], follow: Point | null) {
  const focus = follow ? [follow, ...points] : points;
  const lats = focus.map((p) => p.lat);
  const lons = focus.map((p) => p.lon);
  const latSpan = Math.max(8, Math.max(...lats) - Math.min(...lats));
  const lonSpan = Math.max(10, Math.max(...lons) - Math.min(...lons));
  const midLat = (Math.max(...lats) + Math.min(...lats)) / 2;
  const midLon = (Math.max(...lons) + Math.min(...lons)) / 2;
  const pad = follow ? 0.55 : 0.85;
  return {
    minLat: midLat - (latSpan * pad) / 2 - 2,
    maxLat: midLat + (latSpan * pad) / 2 + 2,
    minLon: midLon - (lonSpan * pad) / 2 - 2,
    maxLon: midLon + (lonSpan * pad) / 2 + 2,
  };
}

export function WorldMap({
  origin,
  dest,
  plane,
  track,
  follow,
  originLabel,
  destLabel,
  heading = 0,
}: {
  origin: Point;
  dest: Point;
  plane: Point;
  track: Point[];
  follow: boolean;
  originLabel: string;
  destLabel: string;
  heading?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let dead = false;

    const draw = async () => {
      const land = await loadLand();
      if (dead || !canvas) return;
      const parent = canvas.parentElement;
      const w = parent?.clientWidth || 900;
      const h = parent?.clientHeight || 560;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const view = viewFor([origin, dest, plane], follow ? plane : null);
      ctx.fillStyle = "#081018";
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = "rgba(126, 200, 195, 0.08)";
      ctx.lineWidth = 1;
      for (let lon = -180; lon <= 180; lon += 10) {
        const a = project(view.minLat, lon, w, h, view);
        const b = project(view.maxLat, lon, w, h, view);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      for (let lat = -80; lat <= 80; lat += 10) {
        const a = project(lat, view.minLon, w, h, view);
        const b = project(lat, view.maxLon, w, h, view);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      ctx.fillStyle = "#1b3d4c";
      ctx.strokeStyle = "rgba(212, 180, 131, 0.34)";
      for (const ring of land.polygons) {
        ctx.beginPath();
        ring.forEach((pt, i) => {
          const p = project(pt[1], pt[0], w, h, view);
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.closePath();
        ctx.fill("evenodd");
      }

      const nightLon = ((new Date().getUTCHours() + new Date().getUTCMinutes() / 60) - 12) * 15;
      const night = project(0, nightLon + 180, w, h, view);
      const grad = ctx.createLinearGradient(night.x - w * 0.35, 0, night.x + w * 0.35, 0);
      grad.addColorStop(0, "rgba(2, 6, 12, 0)");
      grad.addColorStop(0.5, "rgba(2, 6, 12, 0.28)");
      grad.addColorStop(1, "rgba(2, 6, 12, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const drawLine = (pts: Point[], color: string, width: number) => {
        if (pts.length < 2) return;
        ctx.beginPath();
        pts.forEach((pt, i) => {
          const p = project(pt.lat, pt.lon, w, h, view);
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
      };

      drawLine([origin, dest], "rgba(212, 180, 131, 0.45)", 2);
      drawLine(track.length ? track : [origin, plane], "#f0d7b0", 2.5);

      const mark = (pt: Point, label: string, color: string) => {
        const p = project(pt.lat, pt.lon, w, h, view);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f4efe6";
        ctx.font = "12px sans-serif";
        ctx.fillText(label, p.x + 8, p.y - 8);
      };
      mark(origin, originLabel, "#7ec8c3");
      mark(dest, destLabel, "#d4b483");

      const ac = project(plane.lat, plane.lon, w, h, view);
      ctx.save();
      ctx.translate(ac.x, ac.y);
      ctx.rotate((heading * Math.PI) / 180);
      ctx.fillStyle = "#f0d7b0";
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(7, 8);
      ctx.lineTo(0, 3);
      ctx.lineTo(-7, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    void draw();
    const onResize = () => void draw();
    window.addEventListener("resize", onResize);
    return () => {
      dead = true;
      window.removeEventListener("resize", onResize);
    };
  }, [origin, dest, plane, track, follow, originLabel, destLabel, heading]);

  return <canvas ref={ref} className="world-canvas" />;
}
