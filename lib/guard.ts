import quran from "@/data/quran-plain.json";
import { normalize } from "./text";

const N = 5;
const shingles = (s: string) => {
  const w = normalize(s).split(" ");
  return w.slice(0, Math.max(0, w.length - N + 1)).map((_, i) => w.slice(i, i + N).join(" "));
};
let index: Set<string> | null = null;

const ATTRIBUTION = /[﴿﴾]|(قال|يقول|قول|بيقول|قالنا|قاله) (الله|تعالي|ربنا|رسول الله|الرسول|النبي|سيدنا النبي)|قوله تعالي|عن النبي|في الحديث|حديث (شريف|بيقول)|رواه/;

/** هل الكلام الحر فيه آية أو حديث منسوب؟ النصوص الدينية تطلع من المكتبة بس. */
export function quotesScripture(s: string): boolean {
  if (/[﴿﴾]/.test(s) || ATTRIBUTION.test(normalize(s))) return true;
  index ??= new Set((quran as string[]).flatMap(shingles));
  return shingles(s).some((x) => index!.has(x));
}
