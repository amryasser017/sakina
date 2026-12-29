import { topics } from "./library";
import { normalize } from "./text";
import type { Hadith } from "./types";

const API = "https://hadeethenc.com/api/v1";
const WEEK = 60 * 60 * 24 * 7;
type Row = { id: string; title: string; hadeeth: string; attribution: string; grade: string; explanation: string };
type Listed = { id: string; title: string };
type Found = Listed & { hadith_text?: string };

async function get<T>(path: string): Promise<T | null> {
  try {
    const r = await fetch(API + path, { next: { revalidate: WEEK }, signal: AbortSignal.timeout(6000) });
    if (r.status === 204) return null;
    if (!r.ok) throw new Error(`status ${r.status}`);
    return (await r.json()) as T;
  } catch (e) {
    console.error("hadith_fetch_failed", path.split("?")[0], e instanceof Error ? e.message : "unknown");
    return null; // من غير حديث أحسن من رد واقع
  }
}

/** البخاري أو مسلم أو الاتنين، ودرجته صحيح. أي حاجة تانية تترفض. */
export const isSahihayn = (r: Pick<Row, "attribution" | "grade">) => {
  const a = normalize(r.attribution ?? "");
  // صيغة صريحة كاملة بس. أي إضافة (في مقدمته، معلقا، ملحوظة، كتاب تالت) معناها نستبعده.
  return normalize(r.grade ?? "") === "صحيح" && /^(متفق عليه|(رواه|اخرجه) (البخاري|مسلم)( و(البخاري|مسلم))?)( واللفظ (للبخاري|لمسلم|له))?$/.test(a);
};
// نصوص ما ينفعش تطلع لحد تعبان: الانتحار، وتنفيذ الحدود، والقتال.
const UNSAFE = /قتل نفس|يقتل نفس|حز بها|تردي من جبل|تحسي سما|يجا بها في بطنه|رجم|فارجم|جلد|اضربوا عنق|ضرب عنق|قطع يد|تقطع اليد/;
export const isUsable = (r: Row) => !!r?.id && !!r.hadeeth && isSahihayn(r) && r.hadeeth.length <= 650 && !UNSAFE.test(normalize(r.hadeeth));

const stable = (id: string) => (Number(id) * 7919) % 1009; // ترتيب ثابت ومتنوع بدل أول القائمة دايمًا

async function forTopic(name: string): Promise<Hadith[]> {
  const t = topics[name];
  if (!t) return [];
  const [found, lists] = await Promise.all([
    Promise.all(t.hadithPhrases.map((p) => get<Found[]>(`/hadeeths/search/?phrase=${encodeURIComponent(p)}&language=ar`))),
    Promise.all(t.hadithCategories.map((c) => get<{ data: Listed[] }>(`/hadeeths/list/?language=ar&category_id=${c}&page=1&per_page=100`))),
  ]);
  // البحث بيرجّع أي حديث الكلمة في شرحه، فناخد اللي الكلمة في نصه أو عنوانه، والعنوان الأول
  const searched = found.flatMap((list, i) => {
    const phrase = normalize(t.hadithPhrases[i]);
    const inTitle = (h: Found) => normalize(h.title).includes(phrase);
    const hits = (Array.isArray(list) ? list : []).filter((h) => inTitle(h) || normalize(h.hadith_text ?? "").includes(phrase));
    return [...hits.filter(inTitle), ...hits.filter((h) => !inTitle(h))].slice(0, 16);
  });
  const listed = lists.flatMap((l) => (Array.isArray(l?.data) ? l.data : [])).sort((a, b) => stable(a.id) - stable(b.id));
  const ids = [...new Set([...searched, ...listed].map((h) => h.id))].slice(0, 45);
  if (!ids.length) return [];
  const rows = await get<Row[]>(`/hadeeths/multiple/?ids=${ids.join(",")}&language=ar`);
  const byId = new Map((Array.isArray(rows) ? rows : []).filter(isUsable).map((r) => [String(r.id), r]));
  return ids.flatMap((i) => byId.get(String(i)) ?? []).slice(0, 15).map((r) => ({
    type: "hadith", id: `h:${r.id}`, topic: name, text: r.hadeeth.trim(), attribution: r.attribution, grade: r.grade, explanation: r.explanation, url: `https://hadeethenc.com/ar/browse/hadith/${r.id}`,
  }));
}

export async function hadithFor(names: string[], seen: Set<string>): Promise<Hadith[]> {
  const all = (await Promise.all(names.map(forTopic))).flat();
  return [...new Map(all.filter((h) => !seen.has(h.id)).map((h) => [h.id, h])).values()];
}
