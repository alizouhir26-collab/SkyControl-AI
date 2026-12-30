export function greetingFr(hour: number): string {
  if (hour < 12) return "Bonjour";
  if (hour < 18) return "Bon après-midi";
  return "Bonsoir";
}

export function greetingEn(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function greetingAr(hour: number): string {
  if (hour < 18) return "مرحبا";
  return "مساء الخير";
}

export function greetingEs(hour: number): string {
  if (hour < 12) return "Buenos días";
  if (hour < 18) return "Buenas tardes";
  return "Buenas noches";
}

export function formatMinutes(min: number): string {
  const m = Math.max(0, Math.round(min));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h <= 0) return `${r} min`;
  return `${h} h ${r.toString().padStart(2, "0")}`;
}

export function speakableFlightNumber(flight: string): string {
  return flight.replace(/([A-Z]+)\s*(\d+)/i, "$1 $2").trim();
}

export function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}
