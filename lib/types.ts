export type PhaseId =
  | "boarding"
  | "doors"
  | "pushback"
  | "taxi_out"
  | "takeoff"
  | "climb"
  | "cruise"
  | "descent"
  | "approach"
  | "landing"
  | "taxi_in"
  | "arrival";

export type AnnouncementLang = "fr" | "en" | "ar" | "es";

export type Speaker = "captain" | "crew" | "system" | "passenger";

export type FlightPlan = {
  airline: string;
  airlineCode: string;
  flightNumber: string;
  aircraft: string;
  originIcao: string;
  originCity: string;
  destIcao: string;
  destCity: string;
  originLat: number;
  originLon: number;
  destLat: number;
  destLon: number;
  cruiseAltFt: number;
  eteMinutes: number;
  route: string;
  captainName: string;
  crewName: string;
  languages: AnnouncementLang[];
  scenario: string;
  gate: string;
  delayMin: number;
  services: {
    meal: boolean;
    drinks: boolean;
    snacks: boolean;
  };
  source: "demo" | "manual" | "simbrief";
};

export type Weather = {
  icao: string;
  raw: string;
  tempC: number | null;
  windKt: number | null;
  windDir: number | null;
  sky: string;
  summaryFr: string;
  summaryEn: string;
};

export type Telemetry = {
  lat: number;
  lon: number;
  altitudeFt: number;
  altitudeAglFt: number;
  groundSpeedKt: number;
  verticalSpeedFpm: number;
  heading: number;
  onGround: boolean;
  parkingBrake: boolean;
  enginesRunning: boolean;
  simTimeIso: string;
  source: "demo" | "msfs";
};

export type Passenger = {
  id: string;
  name: string;
  nationality: string;
  age: number;
  seat: string;
  fear: number;
  connecting: boolean;
  connectionCity: string | null;
  satisfaction: number;
  mood: string;
  cabin: "Affaires" | "Économie";
  reaction: string;
};

export type Announcement = {
  id: string;
  phase: PhaseId;
  speaker: Speaker;
  lang: AnnouncementLang;
  title: string;
  text: string;
  status: "queued" | "speaking" | "done" | "cancelled";
};

export type CabinEvent = {
  id: string;
  at: number;
  kind: "phase" | "announcement" | "passenger" | "crew" | "landing" | "system";
  text: string;
};

export type ChatMessage = {
  id: string;
  role: "captain" | "crew";
  text: string;
  at: number;
};

export type LandingReport = {
  verticalSpeedFpm: number;
  grade: "parfait" | "bon" | "ferme" | "dur";
  applause: boolean;
  feedback: string;
};

export type LiveState = {
  running: boolean;
  finished: boolean;
  mode: "demo" | "msfs";
  plan: FlightPlan;
  phase: PhaseId;
  telemetry: Telemetry;
  passengers: Passenger[];
  announcements: Announcement[];
  events: CabinEvent[];
  chat: ChatMessage[];
  satisfaction: number;
  progress: number;
  distanceRemainingNm: number;
  eteRemainingMin: number;
  landing: LandingReport | null;
  summary: string | null;
  weatherOrigin: Weather | null;
  weatherDest: Weather | null;
  track: Array<{ lat: number; lon: number }>;
  paused?: boolean;
  muted?: boolean;
  serviceProgress?: number;
  boardingLabel?: string;
  callBell?: { seat: string; name: string } | null;
  updatedAt: number;
};
