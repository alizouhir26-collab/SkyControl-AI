import { NextResponse } from "next/server";
import { allow, clientKey } from "@/lib/rateLimit";

export async function POST(request: Request) {
  if (!allow(`tts:${clientKey(request)}`, 80, 60_000)) {
    return NextResponse.json({ error: "Trop de demandes vocales." }, { status: 429 });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return new NextResponse(null, { status: 204 });
  }

  let payload: { text?: string; lang?: string; speaker?: string };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return NextResponse.json({ error: "Texte illisible." }, { status: 400 });
  }

  const text = (payload.text || "").trim().slice(0, 700);
  if (!text) {
    return NextResponse.json({ error: "Texte requis." }, { status: 400 });
  }

  const voice = payload.speaker === "captain" ? "onyx" : "nova";
  try {
    const response = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "tts-1",
        voice,
        input: text,
      }),
    });
    if (!response.ok) {
      return new NextResponse(null, { status: 204 });
    }
    const audio = await response.arrayBuffer();
    return new NextResponse(audio, {
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" },
    });
  } catch {
    return new NextResponse(null, { status: 204 });
  }
}
