// يبني data/ayat.json من نص مجمع الملك فهد + التفسير الميسر.
// كل آية بتتقارن بين 3 نسخ مستقلة، وأي اختلاف بيوقف البناء.
import { readFile, writeFile } from "node:fs/promises";

const BASE = "https://raw.githubusercontent.com/fawazahmed0/quran-api/1/editions/";
const get = async (u) => {
  const r = await fetch(u);
  if (!r.ok) throw new Error(`${u}: ${r.status}`);
  return r.json();
};
const toMap = (j) => new Map(j.quran.map((v) => [`${v.chapter}:${v.verse}`, v.text.trim()]));

// هيكل الحروف فقط: يشيل التشكيل والألف والهمزات عشان الرسم العثماني يتقارن بالإملائي.
export const skeleton = (s) =>
  s.normalize("NFC").replace(/[ىي]/g, "ي").replace(/[ؤئءأإآٱاٰو]/g, "").replace(/ة/g, "ه").replace(/[^\u0621-\u064A]/g, "").replace(/[ـي]/g, "").replace(/(.)\1+/g, "$1");

const [uth, simple, tafsir, risan] = await Promise.all([
  get(BASE + "ara-quranuthmanihaf.json").then(toMap),
  get(BASE + "ara-quransimple.json").then(toMap),
  get(BASE + "ara-kingfahadquranc.json").then(toMap),
  get("https://cdn.jsdelivr.net/npm/quran-json@3.1.2/dist/quran.json").catch(async () =>
    JSON.parse(await readFile(process.env.QURAN_JSON, "utf8"))),
]);
const names = new Map(risan.map((c) => [c.id, c.name]));
const third = new Map(risan.flatMap((c) => c.verses.map((v) => [`${c.id}:${v.id}`, v.text])));
for (const [n, m] of Object.entries({ uth, simple, tafsir, third }))
  if (m.size !== 6236) throw new Error(`${n}: ${m.size} آية بدل 6236`);

const themes = JSON.parse(await readFile("data/ayah-themes.json", "utf8"));
const byKey = new Map();
for (const [t, keys] of Object.entries(themes))
  for (const k of keys) byKey.set(k, [...(byKey.get(k) ?? []), t]);

const bad = [], out = [];
const cmp = (a, b) => a[0] - b[0] || a[1] - b[1];
for (const k of [...byKey.keys()].sort((a, b) => cmp(a.split(":").map(Number), b.split(":").map(Number)))) {
  const [s, a] = k.split(":").map(Number);
  // البسملة ملزوقة بأول آية في بعض النسخ
  const sk = [uth, simple, third].map((m) => skeleton(m.get(k) ?? ""));
  if (!sk[0] || sk[0] !== sk[1] || sk[0] !== sk[2]) bad.push([k, ...sk]);
  out.push({ id: `q:${k}`, surah: names.get(s), ayah: a, text: uth.get(k).replace(/[*\u06DE]/g, "").trim(), // علامة ربع الحزب مش من نص الآية
    plain: simple.get(k).replace(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g, ""), tafsir: tafsir.get(k), themes: byKey.get(k) });
}
if (bad.length) { console.error("اختلاف:", bad); process.exit(1); }
await writeFile("data/ayat.json", JSON.stringify(out, null, 1) + "\n");
// القرآن كامل من غير تشكيل: لكشف أي آية يكتبها الـAI في كلامه الحر
await writeFile("data/quran-plain.json", JSON.stringify([...simple.values()].map((t) => t.replace(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g, ""))) + "\n");
console.log(`تمام: ${out.length} آية متطابقة في 3 مصادر`);
