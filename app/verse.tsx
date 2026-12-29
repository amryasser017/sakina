"use client";
import { useState } from "react";
import type { Source } from "@/lib/types";
import { Mark } from "./icons";

/** الكلمات بتظهر واحدة واحدة أول ما الآية توصل. السرعة بتزيد مع الآيات الطويلة عشان محدش يستنى. */
function Words({ text, reveal }: { text: string; reveal: boolean }) {
  const words = text.split(" ");
  const step = Math.min(140, 3200 / words.length);
  if (!reveal) return <>{text}</>;
  return <>{words.map((w, i) => <span key={i}><span className="word" style={{ animationDelay: `${500 + i * step}ms` }}>{w}</span>{i < words.length - 1 && " "}</span>)}</>;
}

export default function Verse({ s, saved, onSave, reveal = false }: { s: Source; saved: boolean; onSave: () => void; reveal?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <article className={`verse ${s.type} ${reveal ? "reveal" : ""}`}>
      <p className="text" lang="ar"><Words text={s.text} reveal={reveal} /></p>
      <p className="ref">{s.type === "ayah" ? `سورة ${s.surah}، الآية ${s.ayah}` : `حديث ${s.grade}، ${s.attribution}`}</p>
      <div className="actions">
        <button aria-pressed={saved} onClick={onSave}><Mark on={saved} />{saved ? "محفوظ" : "احفظ"}</button>
        <button aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "اقفل الشرح" : "الشرح"}</button>
        <a href={s.url} target="_blank" rel="noreferrer">المصدر</a>
      </div>
      <div className="fold" data-open={open} inert={!open}><div>
        <p className="tafsir">{s.type === "ayah" ? s.tafsir : s.explanation}</p>
        <small>{s.type === "ayah" ? "من التفسير الميسّر، مجمع الملك فهد" : "من موسوعة الأحاديث النبوية HadeethEnc.com"}</small>
      </div></div>
    </article>
  );
}
