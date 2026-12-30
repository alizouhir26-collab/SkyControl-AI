import { greetingAr, greetingEn, greetingEs, greetingFr, speakableFlightNumber, uid } from "./format";
import { translateCabinMessage } from "./translatePa";
import type { Announcement, AnnouncementLang, FlightPlan, PhaseId, Weather } from "./types";

type Ctx = {
  plan: FlightPlan;
  hour: number;
  originWx: Weather | null;
  destWx: Weather | null;
  eteMinutes: number;
  cruiseAltFt: number;
  poiFr?: string;
  poiEn?: string;
};

function fill(plan: FlightPlan) {
  return {
    airline: plan.airline,
    flight: speakableFlightNumber(`${plan.airlineCode} ${plan.flightNumber}`),
    aircraft: plan.aircraft,
    origin: plan.originCity,
    dest: plan.destCity,
    captain: plan.captainName,
    crew: plan.crewName,
  };
}

function weatherLine(lang: AnnouncementLang, wx: Weather | null, city: string): string {
  if (!wx) {
    if (lang === "en") return `The latest weather in ${city} will be confirmed during descent.`;
    if (lang === "ar") return `سيتم تأكيد الطقس في ${city} أثناء الهبوط.`;
    if (lang === "es") return `El tiempo en ${city} se confirmará durante el descenso.`;
    return `La météo à ${city} sera confirmée pendant la descente.`;
  }
  if (lang === "en") return wx.summaryEn;
  if (lang === "es") return wx.summaryEn.replace("Weather", "El tiempo");
  if (lang === "ar") return wx.summaryFr;
  return wx.summaryFr;
}

function textFor(
  key: string,
  lang: AnnouncementLang,
  ctx: Ctx,
): { speaker: Announcement["speaker"]; title: string; text: string } | null {
  const f = fill(ctx.plan);
  const g =
    lang === "en" ? greetingEn(ctx.hour) : lang === "es" ? greetingEs(ctx.hour) : lang === "ar" ? greetingAr(ctx.hour) : greetingFr(ctx.hour);
  const destWx = weatherLine(lang, ctx.destWx, f.dest);
  const ete = Math.max(20, Math.round(ctx.eteMinutes));
  const scenario = ctx.plan.scenario.trim();

  const table: Record<string, Partial<Record<AnnouncementLang, { speaker: Announcement["speaker"]; title: string; text: string }>>> = {
    boarding_captain: {
      fr: {
        speaker: "captain",
        title: "Bienvenue du commandant",
        text: `${g}, ici le commandant ${f.captain}. Au nom de ${f.airline}, bienvenue à bord de notre ${f.aircraft}. Nous assurons le vol ${f.flight} à destination de ${f.dest}. L'embarquement se termine, le départ est prévu sous peu. Merci de votre confiance.${scenario ? " " + scenario : ""}`,
      },
      en: {
        speaker: "captain",
        title: "Captain welcome",
        text: `${g}, this is Captain ${f.captain}. On behalf of ${f.airline}, welcome aboard our ${f.aircraft}. This is flight ${f.flight} to ${f.dest}. Boarding is almost complete and we will be departing shortly. Thank you for flying with us.`,
      },
      es: {
        speaker: "captain",
        title: "Bienvenida del comandante",
        text: `${g}, les habla el comandante ${f.captain}. En nombre de ${f.airline}, bienvenidos a bordo de nuestro ${f.aircraft}. Este es el vuelo ${f.flight} con destino a ${f.dest}. En breve iniciaremos la salida.`,
      },
      ar: {
        speaker: "captain",
        title: "ترحيب القبطان",
        text: `${g}، معكم القبطان ${f.captain}. باسم ${f.airline}، أهلا بكم على متن رحلتنا ${f.flight} المتجهة إلى ${f.dest}.`,
      },
    },
    boarding_crew: {
      fr: {
        speaker: "crew",
        title: "Accueil cabine",
        text: `${g} et bienvenue à bord. Je m'appelle ${f.crew}, chef de cabine. Merci de ranger vos bagages dans les coffres ou sous le siège devant vous, et d'attacher votre ceinture. Notre équipe est à votre disposition jusqu'à ${f.dest}.`,
      },
      en: {
        speaker: "crew",
        title: "Cabin welcome",
        text: `${g} and welcome aboard. My name is ${f.crew}, your cabin manager. Please stow your bags in the overhead bins or under the seat in front of you, and fasten your seatbelt. We are here to look after you until ${f.dest}.`,
      },
      es: {
        speaker: "crew",
        title: "Bienvenida de cabina",
        text: `${g} y bienvenidos a bordo. Me llamo ${f.crew}. Guarden su equipaje y abróchense el cinturón. Estamos a su disposición hasta ${f.dest}.`,
      },
      ar: {
        speaker: "crew",
        title: "ترحيب الطاقم",
        text: `${g}، أنا ${f.crew} رئيسة طاقم الضيافة. يرجى وضع الأمتعة وربط حزام الأمان.`,
      },
    },
    safety: {
      fr: {
        speaker: "crew",
        title: "Consignes de sécurité",
        text: `Mesdames et messieurs, votre attention s'il vous plaît pour les consignes de sécurité. Les issues de secours sont situées à l'avant, au milieu et à l'arrière de la cabine. En cas de dépressurisation, des masques à oxygène tomberont automatiquement. Les gilets de sauvetage se trouvent sous votre siège. Il est interdit de fumer à bord, y compris les cigarettes électroniques. Merci de garder votre ceinture attachée dès que vous êtes assis.`,
      },
      en: {
        speaker: "crew",
        title: "Safety briefing",
        text: `Ladies and gentlemen, your attention please for the safety briefing. Emergency exits are located at the front, middle and rear of the cabin. If the cabin pressure changes, oxygen masks will drop automatically. Life vests are under your seat. Smoking, including electronic cigarettes, is forbidden. Please keep your seatbelt fastened while seated.`,
      },
      es: {
        speaker: "crew",
        title: "Demostración de seguridad",
        text: `Señoras y señores, su atención por favor para las instrucciones de seguridad. Las salidas de emergencia están delante, en el centro y detrás de la cabina. Está prohibido fumar a bordo. Mantengan el cinturón abrochado.`,
      },
      ar: {
        speaker: "crew",
        title: "تعليمات السلامة",
        text: `سيداتي وسادتي، نرجو الانتباه لتعليمات السلامة. مخارج الطوارئ في المقدمة والوسط والمؤخرة. يمنع التدخين على متن الطائرة. يرجى ربط حزام الأمان.`,
      },
    },
    doors: {
      fr: {
        speaker: "crew",
        title: "Portes automatiques",
        text: `Équipage, portes en automatique et vérification croisée. Mesdames et messieurs, les portes sont fermées. Nous allons quitter le poste de stationnement. Merci de rester assis, ceinture attachée.`,
      },
      en: {
        speaker: "crew",
        title: "Doors to automatic",
        text: `Cabin crew, doors to automatic and cross-check. Ladies and gentlemen, the doors are now closed. We are about to leave the stand. Please remain seated with your seatbelt fastened.`,
      },
      es: {
        speaker: "crew",
        title: "Puertas cerradas",
        text: `Tripulación, puertas en automático. Señoras y señores, las puertas están cerradas. Permanezcan sentados.`,
      },
      ar: {
        speaker: "crew",
        title: "إغلاق الأبواب",
        text: `الأبواب مغلقة. يرجى البقاء في مقاعدكم وربط الأحزمة.`,
      },
    },
    taxi: {
      fr: {
        speaker: "captain",
        title: "Briefing roulage",
        text: `${g} à nouveau, ici le commandant. Nous roulons vers la piste. Le temps de vol jusqu'à ${f.dest} sera d'environ ${ete} minutes. Nous prévoyons une croisière vers ${Math.round(ctx.cruiseAltFt / 100) * 100} pieds. ${destWx}`,
      },
      en: {
        speaker: "captain",
        title: "Taxi briefing",
        text: `${g} again from the flight deck. We are taxiing to the runway. Flight time to ${f.dest} will be about ${ete} minutes. We expect to cruise around ${Math.round(ctx.cruiseAltFt)} feet. ${destWx}`,
      },
      es: {
        speaker: "captain",
        title: "Rodaje",
        text: `Estamos rodando hacia la pista. El vuelo a ${f.dest} durará unos ${ete} minutos. ${destWx}`,
      },
      ar: {
        speaker: "captain",
        title: "السير إلى المدرج",
        text: `نحن نتجه إلى المدرج. مدة الرحلة إلى ${f.dest} حوالي ${ete} دقيقة.`,
      },
    },
    after_takeoff: {
      fr: {
        speaker: "crew",
        title: "Après le décollage",
        text: `Mesdames et messieurs, nous avons décollé de ${f.origin}. Le commandant éteindra le signal ceinture dès que possible. En attendant, merci de rester assis.`,
      },
      en: {
        speaker: "crew",
        title: "After takeoff",
        text: `Ladies and gentlemen, we have departed ${f.origin}. The captain will switch off the seatbelt sign when it is safe. Until then, please remain seated.`,
      },
      es: {
        speaker: "crew",
        title: "Tras el despegue",
        text: `Hemos despegado de ${f.origin}. Permanezcan sentados hasta que se apague la señal del cinturón.`,
      },
      ar: {
        speaker: "crew",
        title: "بعد الإقلاع",
        text: `لقد أقلعنا من ${f.origin}. يرجى البقاء جالسين حتى إطفاء إشارة الحزام.`,
      },
    },
    cruise_captain: {
      fr: {
        speaker: "captain",
        title: "Annonce croisière",
        text: `Ici le commandant ${f.captain}. Nous sommes en croisière vers ${f.dest}. ${destWx} Le reste du vol devrait être calme. N'hésitez pas à faire appel à ${f.crew} et à l'équipage de cabine.`,
      },
      en: {
        speaker: "captain",
        title: "Cruise update",
        text: `This is Captain ${f.captain}. We are now in cruise towards ${f.dest}. ${destWx} The rest of the flight should be smooth. Please call ${f.crew} and the cabin crew if you need anything.`,
      },
      es: {
        speaker: "captain",
        title: "Crucero",
        text: `Estamos en crucero hacia ${f.dest}. ${destWx}`,
      },
      ar: {
        speaker: "captain",
        title: "الطيران المستوي",
        text: `نحن الآن في مرحلة الطيران المستوي نحو ${f.dest}.`,
      },
    },
    service: {
      fr: {
        speaker: "crew",
        title: "Service à bord",
        text: serviceFr(ctx.plan),
      },
      en: {
        speaker: "crew",
        title: "Cabin service",
        text: serviceEn(ctx.plan),
      },
      es: {
        speaker: "crew",
        title: "Servicio",
        text: `En unos minutos pasaremos por la cabina con el servicio a bordo. Gracias por su paciencia.`,
      },
      ar: {
        speaker: "crew",
        title: "الخدمة",
        text: `سنبدأ قريبا خدمة المقصورة. شكرا لصبركم.`,
      },
    },
    poi: {
      fr: {
        speaker: "captain",
        title: "Point d'intérêt",
        text: `Si vous regardez par le hublot, nous survolons actuellement ${ctx.poiFr || "un point remarquable de notre route"}. Le temps reste favorable pour la suite vers ${f.dest}.`,
      },
      en: {
        speaker: "captain",
        title: "Point of interest",
        text: `If you look out of the window, we are currently flying near ${ctx.poiEn || "a notable point on our route"}. Conditions remain favourable as we continue to ${f.dest}.`,
      },
      es: {
        speaker: "captain",
        title: "Punto de interés",
        text: `Estamos sobrevolando ${ctx.poiFr || "un punto destacado de la ruta"}.`,
      },
      ar: {
        speaker: "captain",
        title: "معلم على الطريق",
        text: `نحن نحلق الآن قرب ${ctx.poiFr || "معلم على مسارنا"}.`,
      },
    },
    descent: {
      fr: {
        speaker: "captain",
        title: "Début de descente",
        text: `Mesdames et messieurs, nous commençons notre descente vers ${f.dest}. Nous nous poserons dans une vingtaine de minutes. ${destWx} Merci de regagner vos places et d'attacher vos ceintures.`,
      },
      en: {
        speaker: "captain",
        title: "Top of descent",
        text: `Ladies and gentlemen, we have started our descent into ${f.dest}. We expect to land in about twenty minutes. ${destWx} Please return to your seats and fasten your seatbelts.`,
      },
      es: {
        speaker: "captain",
        title: "Descenso",
        text: `Comenzamos el descenso hacia ${f.dest}. Regresen a sus asientos y abróchense el cinturón.`,
      },
      ar: {
        speaker: "captain",
        title: "بدء الهبوط",
        text: `نبدأ الآن الهبوط نحو ${f.dest}. يرجى العودة إلى مقاعدكم.`,
      },
    },
    approach: {
      fr: {
        speaker: "crew",
        title: "Préparation cabine",
        text: `Équipage, préparez la cabine pour l'atterrissage. Mesdames et messieurs, merci de redresser vos sièges, de ranger les tablettes et d'ouvrir les stores. Les appareils électroniques doivent être en mode avion.`,
      },
      en: {
        speaker: "crew",
        title: "Cabin secure",
        text: `Cabin crew, secure the cabin for landing. Ladies and gentlemen, please return seat backs and tray tables to the upright position and open the window shades. Electronic devices must be in flight mode.`,
      },
      es: {
        speaker: "crew",
        title: "Cabina lista",
        text: `Tripulación, preparen la cabina para el aterrizaje. Enderecen los respaldos y guarden las mesas.`,
      },
      ar: {
        speaker: "crew",
        title: "تجهيز المقصورة",
        text: `يرجى تعديل المقاعد وإغلاق الطاولات استعدادا للهبوط.`,
      },
    },
    arrival: {
      fr: {
        speaker: "captain",
        title: "Bienvenue à destination",
        text: `${g}, bienvenue à ${f.dest}. La température locale nous a accompagnés jusqu'au parking. Merci d'être restés assis jusqu'à l'arrêt complet et l'extinction du signal ceinture. Au nom de ${f.airline} et de tout l'équipage, nous vous souhaitons une excellente suite de voyage.`,
      },
      en: {
        speaker: "captain",
        title: "Arrival welcome",
        text: `${g}, welcome to ${f.dest}. Please remain seated until we are parked and the seatbelt sign is switched off. On behalf of ${f.airline} and the entire crew, thank you for flying with us.`,
      },
      es: {
        speaker: "captain",
        title: "Llegada",
        text: `Bienvenidos a ${f.dest}. Permanezcan sentados hasta la parada completa. Gracias por volar con ${f.airline}.`,
      },
      ar: {
        speaker: "captain",
        title: "الوصول",
        text: `أهلا بكم في ${f.dest}. يرجى البقاء جالسين حتى التوقف التام. شكرا لاختياركم ${f.airline}.`,
      },
    },
    turbulence: {
      fr: {
        speaker: "captain",
        title: "Turbulences",
        text: `Ici le commandant. Nous traversons une zone de turbulences. Merci de regagner vos places et d'attacher vos ceintures. L'équipage de cabine va également s'asseoir.`,
      },
      en: {
        speaker: "captain",
        title: "Turbulence",
        text: `This is the captain. We are passing through turbulence. Please return to your seats and fasten your seatbelts. Cabin crew will also take their seats.`,
      },
      es: {
        speaker: "captain",
        title: "Turbulencias",
        text: `Atravesamos turbulencias. Regresen a sus asientos y abróchense el cinturón.`,
      },
      ar: {
        speaker: "captain",
        title: "اضطرابات",
        text: `نمر بمنطقة اضطرابات. يرجى الجلوس وربط الأحزمة.`,
      },
    },
    gate: {
      fr: {
        speaker: "crew",
        title: "Porte",
        text: `Bienvenue à bord du vol ${f.flight}, à destination de ${f.dest}. Votre porte d'embarquement est ${ctx.plan.gate}. Merci de vérifier votre numéro de siège.`,
      },
      en: {
        speaker: "crew",
        title: "Gate",
        text: `Welcome aboard flight ${f.flight} to ${f.dest}. Your boarding gate is ${ctx.plan.gate}. Please check your seat number.`,
      },
      es: {
        speaker: "crew",
        title: "Puerta",
        text: `Bienvenidos al vuelo ${f.flight} con destino ${f.dest}. La puerta de embarque es ${ctx.plan.gate}.`,
      },
      ar: {
        speaker: "crew",
        title: "البوابة",
        text: `مرحبا بكم على متن الرحلة ${f.flight} إلى ${f.dest}. بوابة الصعود هي ${ctx.plan.gate}.`,
      },
    },
    delay: {
      fr: {
        speaker: "captain",
        title: "Retard",
        text: `Ici le commandant. Nous avons un retard d'environ ${ctx.plan.delayMin > 0 ? `${ctx.plan.delayMin} minutes` : "quelques minutes"}. Merci de rester assis et de garder vos ceintures accessibles. Nous vous tiendrons informés.`,
      },
      en: {
        speaker: "captain",
        title: "Delay",
        text: `This is the captain. We have a delay of about ${ctx.plan.delayMin > 0 ? `${ctx.plan.delayMin} minutes` : "a few minutes"}. Please remain seated. We will keep you informed.`,
      },
      es: {
        speaker: "captain",
        title: "Retraso",
        text: `Tenemos un retraso de unos ${ctx.plan.delayMin > 0 ? ctx.plan.delayMin : "unos"} minutos. Permanezcan sentados.`,
      },
      ar: {
        speaker: "captain",
        title: "تأخير",
        text: `لدينا تأخير بحوالي ${ctx.plan.delayMin > 0 ? ctx.plan.delayMin : "بضع"} دقيقة. يرجى البقاء جالسين.`,
      },
    },
  };

  const entry = table[key]?.[lang] || table[key]?.fr;
  return entry ?? null;
}

function serviceFr(plan: FlightPlan): string {
  const bits: string[] = [];
  if (plan.services.meal) bits.push("un repas");
  if (plan.services.drinks) bits.push("des boissons");
  if (plan.services.snacks) bits.push("une collation");
  const offer = bits.length ? bits.join(", ") : "une boisson";
  return `Dans quelques instants, l'équipage passera dans la cabine pour vous proposer ${offer}. Merci de laisser l'allée dégagée et de patienter, nous servirons chaque rangée.`;
}

function serviceEn(plan: FlightPlan): string {
  const bits: string[] = [];
  if (plan.services.meal) bits.push("a meal");
  if (plan.services.drinks) bits.push("drinks");
  if (plan.services.snacks) bits.push("a light snack");
  const offer = bits.length ? bits.join(", ") : "a drink";
  return `In a few moments the cabin crew will come through with ${offer}. Please keep the aisle clear, we will serve every row.`;
}

const PHASE_KEYS: Partial<Record<PhaseId, string[]>> = {
  boarding: ["boarding_captain", "boarding_crew", "safety"],
  doors: ["doors"],
  taxi_out: ["taxi"],
  climb: ["after_takeoff"],
  cruise: ["cruise_captain", "service"],
  descent: ["descent"],
  approach: ["approach"],
  arrival: ["arrival"],
};

export function announcementsForPhase(phase: PhaseId, ctx: Ctx): Announcement[] {
  const keys = [...(PHASE_KEYS[phase] || [])];
  if (phase === "boarding") keys.unshift("gate");
  if (phase === "boarding" && ctx.plan.delayMin > 0) keys.push("delay");
  const out: Announcement[] = [];
  for (const key of keys) {
    for (const lang of ctx.plan.languages) {
      const built = textFor(key, lang, ctx);
      if (!built) continue;
      out.push({
        id: uid("ann"),
        phase,
        speaker: built.speaker,
        lang,
        title: built.title,
        text: built.text,
        status: "queued",
      });
    }
  }
  return out;
}

export function specialAnnouncement(
  key: "turbulence" | "poi" | "service" | "delay",
  phase: PhaseId,
  ctx: Ctx,
): Announcement[] {
  const out: Announcement[] = [];
  for (const lang of ctx.plan.languages) {
    const built = textFor(key, lang, ctx);
    if (!built) continue;
    out.push({
      id: uid("ann"),
      phase,
      speaker: built.speaker,
      lang,
      title: built.title,
      text: built.text,
      status: "queued",
    });
  }
  return out;
}

export function passengerAnnouncement(text: string, phase: PhaseId, plan: FlightPlan): Announcement[] {
  return plan.languages.map((lang) => ({
    id: uid("ann"),
    phase,
    speaker: "crew" as const,
    lang,
    title: lang === "fr" ? "Message du commandant" : "Captain message",
    text: lang === "fr"
      ? `Mesdames et messieurs, un message de notre commandant de bord. ${text}`
      : lang === "en"
        ? `Ladies and gentlemen, a message from your captain. ${translateCabinMessage(text, "en")}`
        : lang === "es"
          ? `Señoras y señores, un mensaje de su comandante. ${translateCabinMessage(text, "es")}`
          : `سيداتي وسادتي، رسالة من قائد الطائرة. ${translateCabinMessage(text, "ar")}`,
    status: "queued" as const,
  }));
}

export function defaultPlan(): FlightPlan {
  return {
    airline: "Royal Air Maroc",
    airlineCode: "AT",
    flightNumber: "810",
    aircraft: "Boeing 737-800",
    originIcao: "GMMN",
    originCity: "Casablanca",
    destIcao: "GMMX",
    destCity: "Marrakech",
    originLat: 33.3675,
    originLon: -7.58997,
    destLat: 31.6069,
    destLon: -8.0363,
    cruiseAltFt: 24000,
    eteMinutes: 35,
    route: "GMMN DCT GMMX",
    captainName: "Karim",
    crewName: "Salma",
    languages: ["fr", "en"],
    scenario: "",
    gate: "B12",
    delayMin: 0,
    services: { meal: false, drinks: true, snacks: true },
    source: "demo",
  };
}
