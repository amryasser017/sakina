"use client";
import { useEffect, useRef, useState } from "react";
import type { Reply, Source, Turn } from "@/lib/types";
import { repairAyah } from "@/lib/speech";
import { Mic, Send, Stop } from "./icons";
import { useMic } from "./use-mic";
import Verse from "./verse";

type Item = { role: "user"; text: string } | { role: "assistant"; reply: Reply };
const STORE = "sakina.saved.v1", SEEN = "sakina.seen.v1";
const readSeen = (): string[] => { try { const s = JSON.parse(localStorage.getItem(SEEN) ?? "[]"); return Array.isArray(s) ? s : []; } catch { return []; } };
const addSeen = (ids: string[]) => { try { localStorage.setItem(SEEN, JSON.stringify([...new Set([...ids, ...readSeen()])].slice(0, 40))); } catch {} };
const STARTERS = ["خايف من اللي جاي", "حاسس إني بعيد عن ربنا", "زعلان من حد قريب مني", "متضايق ومش عارف ليه"];

const toTurns = (items: Item[]): Turn[] => items.map((i) => i.role === "user" ? { role: "user", content: i.text }
  : { role: "assistant", content: i.reply.message + (i.reply.sources.length ? `\n[اتعرض: ${i.reply.sources.map((s) => s.id).join("، ")}]` : "") });

function Scholars() {
  return (
    <section className="scholars" aria-label="تواصل مع دار الإفتاء">
      <h2>دار الإفتاء المصرية</h2>
      <a href="tel:107"><b dir="ltr">107</b><span>من جوه مصر</span></a>
      <a href="tel:+20225970400"><b dir="ltr">+20 2 25970400</b><span>من برا مصر</span></a>
      <a href="https://dar-alifta.org/ar/fatwa/fatwa-request" target="_blank" rel="noreferrer"><b>اكتب سؤالك</b><span>على موقع دار الإفتاء</span></a>
      <a href="https://dar-alifta.org/ar/appointment/booking" target="_blank" rel="noreferrer"><b>احجز موعد</b><span>مقابلة مع حد من أهل العلم</span></a>
    </section>
  );
}

function Help() {
  return (
    <section className="help" aria-label="مساعدة دلوقتي">
      <h2>في حد يسمعك دلوقتي</h2>
      <a href="tel:16328"><b dir="ltr">16328</b><span>الدعم النفسي، وزارة الصحة، 24 ساعة</span></a>
      <a href="tel:123"><b dir="ltr">123</b><span>الإسعاف، لو في خطر على حياتك</span></a>
      <p>لو أنت برا مصر، كلّم رقم الطوارئ في بلدك. ولو تقدر، خلّي حد قريب منك يفضل معاك.</p>
    </section>
  );
}

export default function Companion() {
  const [tab, setTab] = useState<"talk" | "saved">("talk");
  const [items, setItems] = useState<Item[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<Source[]>([]);
  const before = useRef("");
  const last = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const mic = useMic((t) => setDraft(`${before.current}${t}`.slice(0, 2000)), setError);

  useEffect(() => { try { const s = JSON.parse(localStorage.getItem(STORE) ?? "[]"); if (Array.isArray(s)) setSaved(s.map((x: Source) => (x.type === "ayah" ? { ...x, text: repairAyah(x.text) } : x))); } catch {} }, []);
  useEffect(() => { if (items.length) last.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [items]);
  useEffect(() => { const b = box.current; if (b) { b.style.height = "auto"; b.style.height = `${Math.min(b.scrollHeight, 168)}px`; } }, [draft, tab]);

  function toggleSave(s: Source) {
    const next = saved.some((x) => x.id === s.id) ? saved.filter((x) => x.id !== s.id) : [s, ...saved];
    setSaved(next);
    try { localStorage.setItem(STORE, JSON.stringify(next)); } catch { setError("المتصفح مانع الحفظ. لو فاتح نافذة خاصة، جرّب نافذة عادية."); }
  }

  async function send() {
    const text = draft.trim();
    if (!text || busy) return;
    mic.stop();
    const prev = items, next: Item[] = [...items, { role: "user", text }];
    setItems(next); setDraft(""); setError(""); setBusy(true);
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ turns: toTurns(next).slice(-40), recent: readSeen() }) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      addSeen(data.sources.map((s: Source) => s.id));
      setItems([...next, { role: "assistant", reply: data }]);
    } catch (e) {
      setItems(prev); setDraft(text);
      setError(e instanceof Error && /[\u0600-\u06FF]/.test(e.message) ? e.message : "الرد ما وصلش. كلامك لسه موجود، دوس إرسال تاني.");
    }
    setBusy(false);
  }

  const crisis = items.some((i) => i.role === "assistant" && i.reply.kind === "crisis");
  const verse = (s: Source, reveal = false) => <Verse key={s.id} s={s} reveal={reveal} saved={saved.some((x) => x.id === s.id)} onSave={() => toggleSave(s)} />;
  // السما بتنوّر درجة مع كل رد، من الليل للفجر
  const dawn = Math.min(1, items.filter((i) => i.role === "assistant").length / 5);
  const groups = [...new Set(saved.map((s) => s.topic || "محفوظات قديمة"))];

  return (
    <div className={`app ${items.length ? "talking" : ""} ${!crisis && dawn >= 0.6 ? "bright" : ""}`} style={{ "--dawn": crisis ? 0 : dawn } as React.CSSProperties}>
      <div className={`heavens ${crisis ? "still" : ""}`} aria-hidden="true"><i className="stars" /><i className="stars far" /><i className="light" /></div>
      <header>
        <strong>سكينة</strong>
        <nav aria-label="الأقسام">
          <button aria-current={tab === "talk" ? "page" : undefined} onClick={() => setTab("talk")}>الكلام</button>
          <button aria-current={tab === "saved" ? "page" : undefined} onClick={() => setTab("saved")}>المحفوظات</button>
        </nav>
      </header>

      {tab === "saved" ? (
        <main className="saved">
          {saved.length ? groups.map((g) => (
            <section key={g}><h2>{g}</h2><div className="cards">{saved.filter((s) => (s.topic || "محفوظات قديمة") === g).map((s) => verse(s))}</div></section>))
            : <div className="empty"><h1>لسه ما حفظتش حاجة</h1><p>لما آية أو حديث يلمسك، دوس «احفظ» وهتلاقيه هنا. المحفوظات بتفضل على الجهاز ده بس.</p></div>}
        </main>
      ) : (<>
        <main className="talk" aria-live="polite">
          {!items.length && (
            <div className="welcome">
              <h1>احكيلي، إيه اللي شاغلك؟</h1>
              <p>اكتب زي ما بتتكلم. هسمعك، ونلاقي سوا آية قريبة من اللي أنت فيه.</p>
              <ul>{STARTERS.map((s) => <li key={s}><button onClick={() => { setDraft(s); box.current?.focus(); }}>{s}</button></li>)}</ul>
            </div>
          )}
          {items.map((i, n) => (
            <div key={n} className={`turn ${i.role}`} ref={n === items.length - 1 ? last : undefined}>
              {i.role === "user" ? <p>{i.text}</p> : <>
                <p>{i.reply.message}</p>
                {i.reply.sources.length > 0 && <div className="verses">{i.reply.sources.map((s) => verse(s, n === items.length - 1))}</div>}
                {i.reply.connection && <p>{i.reply.connection}</p>}
                {i.reply.kind === "scholar" && <Scholars />}
              </>}
            </div>
          ))}
          {busy && <div className="waiting" role="status"><i aria-hidden="true" /><span>بفكر في كلامك</span></div>}
          {crisis && !busy && <Help />}
        </main>
        <footer>
          {error && <p className="error" role="alert">{error}</p>}
          <form onSubmit={(e) => { e.preventDefault(); send(); }}>
            {mic.listening && <span className="wave" aria-hidden="true"><i /><i /><i /><i /><i /></span>}
            <textarea ref={box} rows={1} value={draft} maxLength={2000} aria-label="رسالتك" placeholder={mic.listening ? "سامعك، اتكلم" : "اكتب اللي جواك"} onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(pointer: fine)").matches) { e.preventDefault(); send(); } }} />
            {mic.supported && <button type="button" className={mic.listening ? "mic on" : "mic"} aria-label={mic.listening ? "وقّف المايك" : "اتكلم بالمايك"} onClick={() => { before.current = draft ? `${draft.trimEnd()} ` : ""; setError(""); mic.toggle(); }}>{mic.listening ? <Stop /> : <Mic />}</button>}
            <button className="send" aria-label="إرسال" disabled={busy || !draft.trim()}><Send /></button>
          </form>
          <p className="note">سكينة ذكاء اصطناعي بيساعدك تتأمل، مش شيخ ولا دكتور. كلامك بيتبعت لـClaude عشان يرد، ومش بنخزّنه عندنا.{mic.supported && " المايك بيشتغل بخدمة المتصفح."}</p>
        </footer>
      </>)}
    </div>
  );
}
