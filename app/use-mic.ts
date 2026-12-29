"use client";
import { joinSpeech } from "@/lib/speech";
import { useEffect, useRef, useState } from "react";

type Rec = { lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };

export function useMic(onText: (spoken: string) => void, onError: (m: string) => void) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const rec = useRef<Rec | null>(null);
  const ctor = () => { const w = window as unknown as Record<string, new () => Rec>; return w.SpeechRecognition ?? w.webkitSpeechRecognition; };
  useEffect(() => { setSupported(!!ctor()); return () => rec.current?.abort(); }, []);

  function toggle() {
    if (listening) return rec.current?.stop();
    const r = new (ctor())();
    r.lang = "ar-EG"; r.continuous = true; r.interimResults = true;
    r.onresult = (e) => onText(joinSpeech(Array.from(e.results, (x) => x[0].transcript)));
    r.onerror = (e) => {
      if (e.error === "aborted") return;
      onError(e.error === "not-allowed" || e.error === "service-not-allowed" ? "المايك مقفول. اسمح بيه من إعدادات المتصفح، أو استخدم مايك الكيبورد."
        : e.error === "no-speech" ? "ماسمعتش صوت. دوس المايك وجرّب تاني." : "المايك وقف. جرّب تاني، أو استخدم مايك الكيبورد.");
    };
    r.onend = () => setListening(false);
    rec.current = r;
    try { r.start(); setListening(true); } catch { onError("المايك مش شغال دلوقتي. استخدم مايك الكيبورد."); }
  }
  return { supported, listening, toggle, stop: () => rec.current?.abort() };
}
