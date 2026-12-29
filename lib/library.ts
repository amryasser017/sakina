import ayat from "@/data/ayat.json";
import hadithData from "@/data/hadith.json";
import type { Ayah, Hadith } from "./types";

type HadithRow = { id: string; text: string; attribution: string; grade: string; explanation: string; url: string; themes: string[] };
const hadith = hadithData as HadithRow[];

const ayahById = new Map(ayat.map((a) => [a.id, a]));
const hadithById = new Map(hadith.map((h) => [h.id, h]));

// أي رقم مش في المكتبة بيرجع null، فمستحيل يتعرض نص مش عندنا.
export function getAyah(id: string): Ayah | null {
  const a = ayahById.get(id);
  if (!a) return null;
  return { type: "ayah", id, surah: a.surah, ayah: a.ayah, text: a.text, tafsir: a.tafsir, url: `https://quran.com/${id.slice(2).replace(":", "/")}` };
}
export function getHadith(id: string): Hadith | null {
  const h = hadithById.get(id);
  if (!h) return null;
  const { themes: _t, ...rest } = h;
  return { type: "hadith", ...rest };
}
export const catalogue = () =>
  ["# الآيات", ...ayat.map((a) => `${a.id} | ${a.themes.join("، ")} | ${a.plain}`),
   "# الأحاديث", ...(hadith.length ? hadith.map((h) => `${h.id} | ${h.themes.join("، ")} | ${h.text}`) : ["(لا يوجد أحاديث حاليًا: سيب hadithId فاضي)"])].join("\n");
