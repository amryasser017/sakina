import ayatData from "@/data/ayat.json";
import topicData from "@/data/topics.json";
import type { Ayah } from "./types";

export type Topic = { ayat: string[]; hadithCategories: number[]; hadithPhrases: string[] };
export const topics = topicData as Record<string, Topic>;
const ayat = ayatData as Record<string, { surah: string; text: string; plain: string; tafsir: string }>;

/** آيات الأدراج المطلوبة، من غير تكرار ومن غير اللي ظهر قبل كده. */
export function ayatFor(names: string[], seen: Set<string>): Ayah[] {
  const out = new Map<string, Ayah>();
  for (const topic of names)
    for (const key of topics[topic]?.ayat ?? []) {
      const id = `q:${key}`, a = ayat[key];
      if (!a || seen.has(id) || out.has(id)) continue;
      out.set(id, { type: "ayah", id, topic, surah: a.surah, ayah: Number(key.split(":")[1]), text: a.text, tafsir: a.tafsir, url: `https://quran.com/${key.replace(":", "/")}` });
    }
  return [...out.values()];
}
/** اللي ظهر في المحادثة ما يتكررش. واللي ظهر في محادثات قديمة نبعد عنه طول ما فيه بديل كفاية. */
export function freshAyat(names: string[], seen: Set<string>, recent: Set<string>): Ayah[] {
  const fresh = ayatFor(names, new Set([...seen, ...recent]));
  return fresh.length >= 4 ? fresh : ayatFor(names, seen);
}
/** أول آيتين في كل موضوع هما الأوضح فيه. */
export const isDirect = (a: Ayah) => topics[a.topic].ayat.slice(0, 2).includes(a.id.slice(2));
export const plainOf = (id: string) => ayat[id.slice(2)].plain;
