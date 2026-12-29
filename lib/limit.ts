// عدّاد في ذاكرة السيرفر: بيبطّأ الاستخدام الزايد، لكنه مش سقف مضمون (Vercel ممكن يشغّل أكتر من نسخة).
// السقف الحقيقي هو حد الصرف الشهري في حساب Claude API.
const hits = new Map<string, number[]>();
export function allow(key: string, max: number, windowMs: number, now = Date.now()): boolean {
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) { hits.set(key, recent); return false; }
  hits.set(key, [...recent, now]);
  return true;
}
export const ipOf = (r: Request) => r.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
