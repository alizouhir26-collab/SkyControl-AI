import type { FlightPlan, PhaseId } from "./types";
import { PHASE_LABEL_FR } from "./phases";

export type CrewAction =
  | { type: "reply"; text: string }
  | { type: "announce"; key: "turbulence" | "service" | "passenger" | "delay"; text: string; pa?: string }
  | { type: "cancel"; match: string; text: string }
  | { type: "refuse"; text: string };

function includesAny(text: string, words: string[]): boolean {
  return words.some((w) => text.includes(w));
}

export function cabinMessage(raw: string): string {
  let text = raw.trim();
  text = text.replace(/^(merci de\s+)?(faire\s+)?(une\s+)?annonce\s+(aux\s+)?passagers\s*(que\s+|:\s*)?/i, "");
  text = text.replace(/^(dis|dites)\s+(aux\s+)?passagers\s*(que\s+)?/i, "");
  text = text.trim();
  if (!text) text = raw.trim();
  text = text.charAt(0).toUpperCase() + text.slice(1);
  if (!/[.!?…]$/.test(text)) text += ".";
  return text;
}

export function localCrewReply(
  raw: string,
  plan: FlightPlan,
  phase: PhaseId,
): CrewAction {
  const text = raw.trim().toLowerCase();
  if (!text) {
    return { type: "reply", text: "Je vous écoute, commandant." };
  }

  if (includesAny(text, ["turbulence", "turbulences", "secousse", "attachez"])) {
    return {
      type: "announce",
      key: "turbulence",
      text: `Bien reçu commandant. J'annonce les turbulences en cabine et je fais asseoir l'équipage.`,
    };
  }

  if (includesAny(text, ["service", "repas", "boisson", "collation", "meal", "drink"])) {
    if (phase === "taxi_out" || phase === "takeoff" || phase === "boarding" || phase === "doors") {
      return {
        type: "refuse",
        text: `Commandant, nous sommes encore en phase ${PHASE_LABEL_FR[phase].toLowerCase()}. Je propose de lancer le service une fois en croisière.`,
      };
    }
    return {
      type: "announce",
      key: "service",
      text: `Parfait, nous lançons le service en cabine. Je préviens les passagers.`,
    };
  }

  if (includesAny(text, ["annule", "annuler", "skip", "pas de", "supprime"]) && includesAny(text, ["duty", "boutique", "vente", "annonce", "service"])) {
    return {
      type: "cancel",
      match: "service",
      text: `Compris, je retire l'annonce de service encore en file d'attente.`,
    };
  }

  if (includesAny(text, ["statut", "status", "situation", "comment ça va", "cabine"])) {
    return {
      type: "reply",
      text: `Cabine stable, phase ${PHASE_LABEL_FR[phase].toLowerCase()}, vol ${plan.airlineCode} ${plan.flightNumber} vers ${plan.destCity}. ${plan.crewName} à votre écoute.`,
    };
  }

  if (includesAny(text, ["passager", "passagers", "mesdames", "ladies", "annonce aux"])) {
    return {
      type: "announce",
      key: "passenger",
      pa: cabinMessage(raw),
      text: `Bien reçu, je passe votre message en cabine.`,
    };
  }

  if (includesAny(text, ["retard", "delay", "en retard"])) {
    return {
      type: "announce",
      key: "delay",
      text: `Compris, j'informe la cabine du retard et je garde les passagers assis.`,
    };
  }

  if (includesAny(text, ["sonnette", "appel", "call bell", "siège"])) {
    return {
      type: "reply",
      text: `Je m'en occupe, commandant. Un membre d'équipage va au siège demandé.`,
    };
  }

  if (includesAny(text, ["minimal", "discret", "nuit", "red-eye", "peu d'annonces"])) {
    return {
      type: "reply",
      text: `Bien noté, nous garderons les annonces au minimum pour le reste du vol.`,
    };
  }

  return {
    type: "reply",
    text: `Bien reçu, commandant. Nous sommes en ${PHASE_LABEL_FR[phase].toLowerCase()} vers ${plan.destCity}. Dites-moi si vous voulez une annonce, le service, ou un point cabine.`,
  };
}

export function buildSummary(input: {
  plan: FlightPlan;
  satisfaction: number;
  landingText: string;
  events: string[];
}): string {
  const highlights = input.events.slice(-6).join(" · ");
  return [
    `Vol ${input.plan.airlineCode} ${input.plan.flightNumber} de ${input.plan.originCity} à ${input.plan.destCity} à bord du ${input.plan.aircraft}.`,
    `Satisfaction moyenne des passagers : ${input.satisfaction} sur 100.`,
    input.landingText,
    highlights ? `Moments de cabine : ${highlights}` : "La cabine est restée calme du départ à l'arrivée.",
    `Le commandant ${input.plan.captainName} et ${input.plan.crewName} peuvent clôturer le vol.`,
  ].join(" ");
}
