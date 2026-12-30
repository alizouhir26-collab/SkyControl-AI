export type AirlinePreset = {
  code: string;
  name: string;
  aircraft: string;
  flightNumber: string;
  origin: string;
  dest: string;
};

export const AIRLINES: AirlinePreset[] = [
  { code: "AT", name: "Royal Air Maroc", aircraft: "Boeing 737-800", flightNumber: "810", origin: "GMMN", dest: "GMMX" },
  { code: "AT", name: "Royal Air Maroc", aircraft: "Boeing 787-9", flightNumber: "200", origin: "GMMN", dest: "LFPG" },
  { code: "AF", name: "Air France", aircraft: "Airbus A320", flightNumber: "1234", origin: "LFPG", dest: "LFMN" },
  { code: "TO", name: "Transavia France", aircraft: "Boeing 737-800", flightNumber: "4602", origin: "LFPO", dest: "GMMX" },
  { code: "EK", name: "Emirates", aircraft: "Airbus A380", flightNumber: "751", origin: "OMDB", dest: "LFPG" },
  { code: "BA", name: "British Airways", aircraft: "Airbus A320", flightNumber: "342", origin: "EGLL", dest: "LFPG" },
];
