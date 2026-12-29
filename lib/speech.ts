/** بعض متصفحات الموبايل بترجّع كل نتيجة وفيها الكلام القديم من الأول، فكان بيتكتب مرتين. */
export const joinSpeech = (parts: string[]) =>
  parts.map((p) => p.trim().replace(/\s+/g, " ")).filter(Boolean).reduce((all, p) => (p.startsWith(all) ? p : all.endsWith(p) ? all : `${all} ${p}`), "");
/** نسخة قديمة حفظت آيات فيها التنوين مفصول عن الألف. */
export const repairAyah = (t: string) => t.replace(/([\u08F0-\u08F2]\u0651?) (?=[اى][\u06D6-\u06DC]?(?: |$))/g, "$1").replace(/[*\u06DE]/g, "").trim();
