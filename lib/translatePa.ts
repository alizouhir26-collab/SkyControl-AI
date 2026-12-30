import type { AnnouncementLang } from "./types";

const PHRASES: Record<string, Record<Exclude<AnnouncementLang, "fr">, string>> = {
  "nous attendons une correspondance": {
    en: "We are waiting for a connecting flight.",
    es: "Estamos esperando una conexión.",
    ar: "نحن ننتظر رحلة مواصلة.",
  },
  "merci de rester assis": {
    en: "Please remain seated.",
    es: "Permanezcan sentados.",
    ar: "يرجى البقاء جالسين.",
  },
  "le service va commencer": {
    en: "Cabin service will begin shortly.",
    es: "El servicio de cabina comenzará en breve.",
    ar: "ستبدأ خدمة المقصورة قريبا.",
  },
};

const WORDS: Record<string, Record<Exclude<AnnouncementLang, "fr">, string>> = {
  nous: { en: "we", es: "nosotros", ar: "نحن" },
  attendons: { en: "are waiting", es: "esperamos", ar: "ننتظر" },
  une: { en: "a", es: "una", ar: "" },
  un: { en: "a", es: "un", ar: "" },
  correspondance: { en: "connecting flight", es: "conexión", ar: "رحلة مواصلة" },
  merci: { en: "thank you", es: "gracias", ar: "شكرا" },
  de: { en: "", es: "de", ar: "" },
  rester: { en: "remain", es: "permanecer", ar: "البقاء" },
  assis: { en: "seated", es: "sentados", ar: "جالسين" },
  passagers: { en: "passengers", es: "pasajeros", ar: "الركاب" },
  retard: { en: "delay", es: "retraso", ar: "تأخير" },
  vol: { en: "flight", es: "vuelo", ar: "رحلة" },
};

function normalize(text: string): string {
  return text.trim().toLowerCase().replace(/[.!?…]+$/g, "");
}

export function translateCabinMessage(text: string, lang: AnnouncementLang): string {
  if (lang === "fr") return text;
  const key = normalize(text);
  const phrase = PHRASES[key];
  if (phrase) return phrase[lang];

  const words = key.split(/\s+/).filter(Boolean);
  if (!words.length) return text;
  let known = 0;
  const translated = words.map((word) => {
    const hit = WORDS[word];
    if (!hit) return word;
    known += 1;
    return hit[lang];
  }).filter(Boolean);
  if (known / words.length < 0.6) {
    if (lang === "en") return `The captain asked us to pass on this message: ${text}`;
    if (lang === "es") return `El comandante nos pide transmitir este mensaje: ${text}`;
    return `يطلب القائد نقل هذه الرسالة: ${text}`;
  }
  const sentence = translated.join(" ").replace(/\s+/g, " ").trim();
  const capped = sentence.charAt(0).toUpperCase() + sentence.slice(1);
  return /[.!?]$/.test(capped) ? capped : `${capped}.`;
}
