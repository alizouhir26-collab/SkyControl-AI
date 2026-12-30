import { NextResponse } from "next/server";
import { allow, clientKey } from "@/lib/rateLimit";
import { buildSummary } from "@/lib/crew";
import type { FlightPlan } from "@/lib/types";

export async function POST(request: Request) {
  if (!allow(`summary:${clientKey(request)}`, 10, 60_000)) {
    return NextResponse.json({ error: "Trop de résumés." }, { status: 429 });
  }

  let payload: { plan?: FlightPlan; satisfaction?: number; landingText?: string; events?: string[] };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return NextResponse.json({ error: "Résumé illisible." }, { status: 400 });
  }
  if (!payload.plan) {
    return NextResponse.json({ error: "Plan requis." }, { status: 400 });
  }

  const local = buildSummary({
    plan: payload.plan,
    satisfaction: payload.satisfaction ?? 0,
    landingText: payload.landingText || "Atterrissage non mesuré.",
    events: payload.events || [],
  });

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ summary: local, source: "local" });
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
        temperature: 0.5,
        messages: [
          {
            role: "system",
            content: "Rédige un résumé de vol en français, 4 phrases maximum, ton professionnel de compagnie aérienne.",
          },
          { role: "user", content: local },
        ],
      }),
    });
    if (!response.ok) return NextResponse.json({ summary: local, source: "local" });
    const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const summary = data.choices?.[0]?.message?.content?.trim() || local;
    return NextResponse.json({ summary, source: "ai" });
  } catch {
    return NextResponse.json({ summary: local, source: "local" });
  }
}
