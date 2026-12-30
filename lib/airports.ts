export type Airport = {
  icao: string;
  city: string;
  cityFr: string;
  lat: number;
  lon: number;
};

export type Poi = {
  name: string;
  nameFr: string;
  lat: number;
  lon: number;
  radiusNm: number;
};

export const AIRPORTS: Record<string, Airport> = {
  GMMN: { icao: "GMMN", city: "Casablanca", cityFr: "Casablanca", lat: 33.3675, lon: -7.58997 },
  GMMX: { icao: "GMMX", city: "Marrakech", cityFr: "Marrakech", lat: 31.6069, lon: -8.0363 },
  GMFF: { icao: "GMFF", city: "Fez", cityFr: "Fès", lat: 33.9273, lon: -4.97796 },
  GMTT: { icao: "GMTT", city: "Tangier", cityFr: "Tanger", lat: 35.7269, lon: -5.91689 },
  LFPG: { icao: "LFPG", city: "Paris", cityFr: "Paris", lat: 49.0097, lon: 2.5479 },
  LFPO: { icao: "LFPO", city: "Paris Orly", cityFr: "Paris-Orly", lat: 48.7233, lon: 2.3794 },
  LFML: { icao: "LFML", city: "Marseille", cityFr: "Marseille", lat: 43.4393, lon: 5.2214 },
  LFMN: { icao: "LFMN", city: "Nice", cityFr: "Nice", lat: 43.6584, lon: 7.2159 },
  LFLL: { icao: "LFLL", city: "Lyon", cityFr: "Lyon", lat: 45.7256, lon: 5.0811 },
  EGLL: { icao: "EGLL", city: "London", cityFr: "Londres", lat: 51.47, lon: -0.4543 },
  LEMD: { icao: "LEMD", city: "Madrid", cityFr: "Madrid", lat: 40.4983, lon: -3.5676 },
  LEBL: { icao: "LEBL", city: "Barcelona", cityFr: "Barcelone", lat: 41.2971, lon: 2.0785 },
  LPPT: { icao: "LPPT", city: "Lisbon", cityFr: "Lisbonne", lat: 38.7742, lon: -9.1342 },
  KJFK: { icao: "KJFK", city: "New York", cityFr: "New York", lat: 40.6413, lon: -73.7781 },
  OMDB: { icao: "OMDB", city: "Dubai", cityFr: "Dubaï", lat: 25.2532, lon: 55.3657 },
  OTHH: { icao: "OTHH", city: "Doha", cityFr: "Doha", lat: 25.2731, lon: 51.6081 },
  LIRF: { icao: "LIRF", city: "Rome", cityFr: "Rome", lat: 41.8003, lon: 12.2389 },
  EDDF: { icao: "EDDF", city: "Frankfurt", cityFr: "Francfort", lat: 50.0379, lon: 8.5622 },
  EHAM: { icao: "EHAM", city: "Amsterdam", cityFr: "Amsterdam", lat: 52.3105, lon: 4.7683 },
  LSGG: { icao: "LSGG", city: "Geneva", cityFr: "Genève", lat: 46.2381, lon: 6.1089 },
  GMME: { icao: "GMME", city: "Rabat", cityFr: "Rabat", lat: 34.0515, lon: -6.7515 },
  GMAD: { icao: "GMAD", city: "Agadir", cityFr: "Agadir", lat: 30.325, lon: -9.4131 },
  GMMW: { icao: "GMMW", city: "Nador", cityFr: "Nador", lat: 34.9888, lon: -3.0282 },
  DAAG: { icao: "DAAG", city: "Algiers", cityFr: "Alger", lat: 36.691, lon: 3.2154 },
  DTTA: { icao: "DTTA", city: "Tunis", cityFr: "Tunis", lat: 36.851, lon: 10.2272 },
  HECA: { icao: "HECA", city: "Cairo", cityFr: "Le Caire", lat: 30.1219, lon: 31.4056 },
  GOBD: { icao: "GOBD", city: "Dakar", cityFr: "Dakar", lat: 14.67, lon: -17.0733 },
  LEMG: { icao: "LEMG", city: "Malaga", cityFr: "Malaga", lat: 36.6749, lon: -4.4991 },
  LPPR: { icao: "LPPR", city: "Porto", cityFr: "Porto", lat: 41.2481, lon: -8.6814 },
  EBBR: { icao: "EBBR", city: "Brussels", cityFr: "Bruxelles", lat: 50.9014, lon: 4.4844 },
  LSZH: { icao: "LSZH", city: "Zurich", cityFr: "Zurich", lat: 47.4647, lon: 8.5492 },
  LOWW: { icao: "LOWW", city: "Vienna", cityFr: "Vienne", lat: 48.1103, lon: 16.5697 },
  LTFM: { icao: "LTFM", city: "Istanbul", cityFr: "Istanbul", lat: 41.2753, lon: 28.7519 },
  CYUL: { icao: "CYUL", city: "Montreal", cityFr: "Montréal", lat: 45.4706, lon: -73.7408 },
  KLAX: { icao: "KLAX", city: "Los Angeles", cityFr: "Los Angeles", lat: 33.9416, lon: -118.4085 },
  VHHH: { icao: "VHHH", city: "Hong Kong", cityFr: "Hong Kong", lat: 22.308, lon: 113.9185 },
};

export const POIS: Poi[] = [
  { name: "the Strait of Gibraltar", nameFr: "le détroit de Gibraltar", lat: 35.96, lon: -5.6, radiusNm: 45 },
  { name: "Madrid", nameFr: "Madrid", lat: 40.4168, lon: -3.7038, radiusNm: 40 },
  { name: "Barcelona", nameFr: "Barcelone", lat: 41.3874, lon: 2.1686, radiusNm: 35 },
  { name: "the Pyrenees", nameFr: "les Pyrénées", lat: 42.7, lon: 0.5, radiusNm: 50 },
  { name: "Bordeaux", nameFr: "Bordeaux", lat: 44.8378, lon: -0.5792, radiusNm: 35 },
  { name: "the Atlas Mountains", nameFr: "l'Atlas", lat: 31.06, lon: -7.92, radiusNm: 40 },
  { name: "the Mediterranean coast", nameFr: "la côte méditerranéenne", lat: 36.7, lon: -2.5, radiusNm: 55 },
  { name: "Lyon", nameFr: "Lyon", lat: 45.764, lon: 4.8357, radiusNm: 30 },
  { name: "the Alps", nameFr: "les Alpes", lat: 45.83, lon: 6.86, radiusNm: 45 },
  { name: "Tangier", nameFr: "Tanger", lat: 35.7595, lon: -5.834, radiusNm: 30 },
  { name: "Rabat", nameFr: "Rabat", lat: 34.0209, lon: -6.8416, radiusNm: 25 },
  { name: "the English Channel", nameFr: "la Manche", lat: 50.2, lon: 0.5, radiusNm: 40 },
  { name: "the Sahara", nameFr: "le Sahara", lat: 26.0, lon: -2.0, radiusNm: 80 },
  { name: "the Alps", nameFr: "les Alpes", lat: 45.83, lon: 6.86, radiusNm: 45 },
  { name: "Mont Blanc", nameFr: "le mont Blanc", lat: 45.8326, lon: 6.8652, radiusNm: 28 },
  { name: "the Nile delta", nameFr: "le delta du Nil", lat: 31.0, lon: 31.2, radiusNm: 40 },
];

export function airportOrFallback(icao: string, city?: string, lat?: number, lon?: number): Airport {
  const known = AIRPORTS[icao.toUpperCase()];
  if (known) return known;
  return {
    icao: icao.toUpperCase(),
    city: city || icao.toUpperCase(),
    cityFr: city || icao.toUpperCase(),
    lat: lat ?? 0,
    lon: lon ?? 0,
  };
}
