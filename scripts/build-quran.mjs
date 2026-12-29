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

// المصدر بيفصل التنوين عن الألف اللي بعده ("زُلَفࣰ ا")، وبيحط علامة ربع الحزب كجزء من النص.
const clean = (t) =>
  t.replace(/[*\u06DE\u200E\u200F]/g, "").replace(/([\u08F0-\u08F2]\u0651?) (?=[اى][\u06D6-\u06DC]?(?: |$))/g, "$1").replace(/ +/g, " ").trim();
// حروف كل كلمة لوحدها، من غير تشكيل ولا همزات.
const words = (t) =>
  t.replace(/[\u06DE\u06E9*]/g, "").split(/\s+/).map((w) => w.normalize("NFC").replace(/[ؤئءأإآٱٰـ]/g, "").replace(/[^\u0621-\u064A]/g, "")).filter(Boolean);
const stripMarks = (t) => t.replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u06DE*]/g, "").replace(/ +/g, " ").trim();
const BASMALA = "بسم الله الرحمن الرحيم ";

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

// فحص المصحف كله كلمة بكلمة ضد نسخة مستقلة، مش الآيات المختارة بس.
const text = new Map([...uth].map(([k, t]) => [k, clean(t)]));
const bad = [...text].filter(([k, t]) => words(t).join(" ") !== words(third.get(k)).join(" ")).map(([k]) => k);

const topics = JSON.parse(await readFile("data/topics.json", "utf8"));
const keys = [...new Set(Object.values(topics).flatMap((t) => t.ayat))];
const wrong = keys.filter((k) => !text.has(k) || bad.includes(k));
if (wrong.length) {
  for (const k of wrong) console.error(k, text.get(k), "||", third.get(k));
  throw new Error("آيات مختلفة بين المصادر");
}
const plain = (k) => { const p = stripMarks(simple.get(k)); return k !== "1:1" && p.startsWith(BASMALA) ? p.slice(BASMALA.length) : p; };
const out = Object.fromEntries(keys.map((k) => [k, { surah: names.get(+k.split(":")[0]), text: text.get(k), plain: plain(k), tafsir: tafsir.get(k) }]));
await writeFile("data/ayat.json", JSON.stringify(out, null, 1) + "\n");
// القرآن كامل من غير تشكيل: لكشف أي آية يكتبها الـAI في كلامه الحر
await writeFile("data/quran-plain.json", JSON.stringify([...simple.keys()].map(plain)) + "\n");
console.log(`${keys.length} آية في ${Object.keys(topics).length} موضوع. مطابقة كلمة بكلمة: ${6236 - bad.length} من 6236`, bad.slice(0, 20).join(" "));
