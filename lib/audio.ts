let ambience: { ctx: AudioContext; gain: GainNode; stop: () => void } | null = null;
let currentAudio: HTMLAudioElement | null = null;
let speakToken = 0;

function audioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return AudioCtx ? new AudioCtx() : null;
}

export function playPaChime(volume = 1): void {
  const ctx = audioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [784, 1046];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    const peak = 0.11 * Math.max(0, Math.min(1, volume));
    gain.gain.setValueAtTime(0.0001, now + i * 0.16);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak), now + i * 0.16 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.16 + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + i * 0.16);
    osc.stop(now + i * 0.16 + 0.34);
  });
  window.setTimeout(() => void ctx.close(), 1000);
}

export function startCabinAmbience(level = 0.035): void {
  if (typeof window === "undefined" || ambience) return;
  const ctx = audioContext();
  if (!ctx) return;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.4;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = level;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start();
  ambience = {
    ctx,
    gain,
    stop: () => {
      src.stop();
      void ctx.close();
    },
  };
}

export function setAmbienceLevel(level: number): void {
  if (!ambience) return;
  ambience.gain.gain.setTargetAtTime(Math.max(0, level), ambience.ctx.currentTime, 0.08);
}

export function stopCabinAmbience(): void {
  ambience?.stop();
  ambience = null;
}

export function voiceLang(lang: string): string {
  if (lang === "en") return "en-US";
  if (lang === "es") return "es-ES";
  if (lang === "ar") return "ar-SA";
  return "fr-FR";
}

export function listVoices(lang?: string): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !window.speechSynthesis) return [];
  const voices = window.speechSynthesis.getVoices();
  if (!lang) return voices;
  const prefix = voiceLang(lang).slice(0, 2).toLowerCase();
  const matched = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  return matched.length ? matched : voices;
}

export function pickVoice(lang: string, preferredName?: string): SpeechSynthesisVoice | null {
  const voices = listVoices(lang);
  if (preferredName) {
    const exact = voices.find((v) => v.name === preferredName) || listVoices().find((v) => v.name === preferredName);
    if (exact) return exact;
  }
  return voices[0] || null;
}

export function stopSpeech(): void {
  speakToken += 1;
  if (typeof window !== "undefined") window.speechSynthesis?.cancel();
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.src = "";
    currentAudio = null;
  }
}

export function pauseSpeech(): void {
  if (typeof window !== "undefined") window.speechSynthesis?.pause();
  currentAudio?.pause();
}

export function resumeSpeech(): void {
  if (typeof window !== "undefined") window.speechSynthesis?.resume();
  void currentAudio?.play().catch(() => undefined);
}

function speakBrowser(text: string, lang: string, volume: number, rate: number, voiceName?: string): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      window.setTimeout(resolve, Math.min(8000, 1200 + text.length * 18));
      return;
    }
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = voiceLang(lang);
    utter.voice = pickVoice(lang, voiceName);
    utter.rate = rate;
    utter.volume = Math.max(0, Math.min(1, volume));
    utter.onend = () => resolve();
    utter.onerror = () => resolve();
    window.speechSynthesis.speak(utter);
  });
}

async function speakRemote(text: string, lang: string, speaker: string, volume: number): Promise<boolean> {
  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, lang, speaker }),
    });
    if (res.status !== 200) return false;
    const blob = await res.blob();
    if (!blob.size) return false;
    const url = URL.createObjectURL(blob);
    await new Promise<void>((resolve) => {
      const audio = new Audio(url);
      currentAudio = audio;
      audio.volume = Math.max(0, Math.min(1, volume));
      audio.onended = () => resolve();
      audio.onerror = () => resolve();
      void audio.play().catch(() => resolve());
    });
    URL.revokeObjectURL(url);
    currentAudio = null;
    return true;
  } catch {
    return false;
  }
}

export async function speakLine(options: {
  text: string;
  lang?: string;
  speaker?: string;
  volume?: number;
  rate?: number;
  voiceName?: string;
  muted?: boolean;
}): Promise<void> {
  const token = speakToken;
  const text = options.text.trim();
  if (!text) return;
  const volume = options.volume ?? 1;
  if (options.muted || volume <= 0) {
    await new Promise((resolve) => window.setTimeout(resolve, Math.min(7000, 900 + text.length * 16)));
    return;
  }
  const usedRemote = await speakRemote(text, options.lang || "fr", options.speaker || "crew", volume);
  if (token !== speakToken) return;
  if (!usedRemote) {
    await speakBrowser(text, options.lang || "fr", volume, options.rate ?? 1.02, options.voiceName);
  }
}

export function speakText(text: string, lang = "fr"): void {
  void speakLine({ text, lang, speaker: "crew" });
}
