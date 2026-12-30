import { NextResponse } from "next/server";
import { allow, clientKey } from "@/lib/rateLimit";
import { localCrewReply } from "@/lib/crew";
import type { FlightPlan, PhaseId } from "@/lib/types";

export async function POST(request: Request) {
  if (!allow(`crew:${clientKey(request)}`, 30, 60_000)) {
    return NextResponse.json({ error: "Trop de messages équipage." }, { status: 429 });
  }

  let payload: { message?: string; plan?: FlightPlan; phase?: PhaseId };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return NextResponse.json({ error: "Message illisible." }, { status: 400 });
  }

  const message = (payload.message || "").trim().slice(0, 500);
  if (!message || !payload.plan || !payload.phase) {
    return NextResponse.json({ error: "Message, plan et phase requis." }, { status: 400 });
  }

  const fallback = localCrewReply(message, payload.plan, payload.phase);
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ action: fallback, source: "local" });
  }

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.6,
        messages: [
          {
            role: "system",
            content:
              "Tu es le chef de cabine d'un vol. Réponds en français, en une ou deux phrases, dans le contexte de la phase de vol. N'invente pas de procédures dangereuses.",
          },
          {
            role: "user",
            content: `Phase: ${payload.phase}. Vol ${payload.plan.airlineCode}${payload.plan.flightNumber} ${payload.plan.originCity}-${payload.plan.destCity}. Message du commandant: ${message}`,
          },
        ],
      }),
    });
    if (!response.ok) {
      return NextResponse.json({ action: fallback, source: "local" });
    }
    const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) return NextResponse.json({ action: fallback, source: "local" });
    if (fallback.type === "announce" || fallback.type === "cancel" || fallback.type === "refuse") {
      return NextResponse.json({ action: { ...fallback, text }, source: "ai" });
    }
    return NextResponse.json({ action: { type: "reply", text }, source: "ai" });
  } catch {
    return NextResponse.json({ action: fallback, source: "local" });
  }
}
