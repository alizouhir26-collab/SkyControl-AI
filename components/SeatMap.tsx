"use client";

import type { Passenger } from "@/lib/types";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

function seatColor(pax: Passenger | undefined): string {
  if (!pax) return "rgba(255,255,255,0.06)";
  if (pax.satisfaction >= 85) return "#93c9a4";
  if (pax.satisfaction >= 70) return "#d7b98a";
  return "#e08a78";
}

export function SeatMap({
  passengers,
  selectedId,
  onSelect,
  callSeat,
}: {
  passengers: Passenger[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  callSeat?: string | null;
}) {
  const bySeat = new Map(passengers.map((p) => [p.seat, p]));
  const rows = Math.max(8, ...passengers.map((p) => Number.parseInt(p.seat, 10) || 0));

  return (
    <div className="seatmap" aria-label="Plan cabine">
      {Array.from({ length: rows }, (_, i) => i + 1).map((row) => (
        <div className="seat-row" key={row}>
          <span className="muted">{row}</span>
          {LETTERS.slice(0, 3).map((letter) => {
            const pax = bySeat.get(`${row}${letter}`);
            return (
              <button
                key={letter}
                type="button"
                className={`seat ${pax ? "" : "empty"}`}
                style={{ background: seatColor(pax), outline: pax?.seat === callSeat ? "2px solid #e08a78" : pax?.id === selectedId ? "2px solid #f3e2c4" : "none" }}
                onClick={() => pax && onSelect(pax.id)}
                title={pax ? `${pax.seat} ${pax.name}` : `${row}${letter}`}
              >
                {letter}
              </button>
            );
          })}
          <span />
          {LETTERS.slice(3).map((letter) => {
            const pax = bySeat.get(`${row}${letter}`);
            return (
              <button
                key={letter}
                type="button"
                className={`seat ${pax ? "" : "empty"}`}
                style={{ background: seatColor(pax), outline: pax?.seat === callSeat ? "2px solid #e08a78" : pax?.id === selectedId ? "2px solid #f3e2c4" : "none" }}
                onClick={() => pax && onSelect(pax.id)}
                title={pax ? `${pax.seat} ${pax.name}` : `${row}${letter}`}
              >
                {letter}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
