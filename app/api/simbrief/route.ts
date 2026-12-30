import { NextResponse } from "next/server";
import { allow, clientKey } from "@/lib/rateLimit";
import { defaultPlan } from "@/lib/announcements";
import { planFromSimbrief } from "@/lib/simbrief";

const USER_RE = /^[A-Za-z0-9_.-]{1,40}$/;

export async function GET(request: Request) {
  if (!allow(`simbrief:${clientKey(request)}`, 8, 60_000)) {
    return NextResponse.json({ error: "Trop de demandes SimBrief. Réessayez dans une minute." }, { status: 429 });
  }

  const username = new URL(request.url).searchParams.get("username")?.trim() || "";
  if (!USER_RE.test(username)) {
    return NextResponse.json({ error: "Identifiant SimBrief invalide." }, { status: 400 });
  }

  const key = /^\d+$/.test(username) ? "userid" : "username";
  const url = `https://www.simbrief.com/api/xml.fetcher.php?${key}=${encodeURIComponent(username)}&json=v2&client=skycontrol-cabin`;

  try {
    const response = await fetch(url, { cache: "no-store" });
    const body = await response.text();
    if (!response.ok) {
      return NextResponse.json(
        { error: "SimBrief n'a pas trouvé de plan pour cet identifiant. Générez d'abord un OFP." },
        { status: 404 },
      );
    }
    const raw = JSON.parse(body) as unknown;
    const plan = planFromSimbrief(raw, defaultPlan());
    return NextResponse.json({ plan });
  } catch {
    return NextResponse.json({ error: "SimBrief est injoignable pour le moment." }, { status: 502 });
  }
}
