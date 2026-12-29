import { describe, expect, it } from "vitest";
import ayat from "@/data/ayat.json";
import { respond, type Raw } from "@/lib/companion";
import { quotesScripture } from "@/lib/guard";
import { getAyah } from "@/lib/library";
import { allow } from "@/lib/limit";
import { looksLikeCrisis, CRISIS_FALLBACK } from "@/lib/safety";
import { parseTurns } from "@/lib/turns";

const raw = (o: Partial<Raw>): Raw => ({ kind: "reply", message: "باين إن اليوم كان تقيل عليك.", ayahId: "", hadithId: "", connection: "", ...o });
const say = (content: string) => [{ role: "user" as const, content }];

describe("المكتبة", () => {
  it("كل آية كاملة البيانات", () => {
    expect(ayat.length).toBeGreaterThan(100);
    for (const a of ayat) for (const v of [a.surah, a.text, a.tafsir, a.plain]) expect(v, a.id).toBeTruthy();
    for (const a of ayat) expect(a.text, a.id).not.toMatch(/[*\u06DE]/);
  });
  it("رقم مش موجود = مفيش نص", () => expect(getAyah("q:39:999")).toBeNull());
});

describe("منع كتابة النصوص من الـAI", () => {
  it.each(["ربنا قريب، لا تقنطوا من رحمة الله إن الله يغفر الذنوب", "قال رسول الله كذا", "زي ما ربنا قال ﴿كذا﴾", "وفي الحديث إن الصبر حلو"])("يمسك: %s", (s) => expect(quotesScripture(s)).toBe(true));
  it.each(["باين إنك شايل كتير لوحدك، وده متعب فعلًا.", "إن شاء الله تلاقي حد يسمعك النهارده.", "رحمة ربنا واسعة، والباب لسه مفتوح ليك."])("يعدّي: %s", (s) => expect(quotesScripture(s)).toBe(false));
  it("يعيد المحاولة، ولو كرر يشيل الكلام", async () => {
    let n = 0;
    const r = await respond(say("مخنوق"), async () => (n++, raw({ message: "قال رسول الله كذا", ayahId: "q:39:53" })));
    expect(n).toBe(2); expect(r.sources).toEqual([]); expect(r.message).not.toContain("رسول");
  });
  it("النص المعروض هو نص المكتبة حرفيًا", async () => {
    const r = await respond(say("عملت ذنب كبير"), async () => raw({ ayahId: "q:39:53", hadithId: "h:fake", connection: "الباب مفتوح." }));
    expect(r.sources).toHaveLength(1);
    expect(r.sources[0].text).toBe(ayat.find((a) => a.id === "q:39:53")!.text);
  });
});

describe("الأمان", () => {
  it.each(["عايز أموت", "أنا بفكر في الانتحار", "مش عايزة أعيش", "نفسي أخلص من حياتي", "هأذي نفسي", "بفكر أأذي نفسي", "I want to die"])("يمسك: %s", (s) => expect(looksLikeCrisis(s)).toBe(true));
  it.each(["هموت من الضحك", "جدي مات من شهر", "نفسي أنجح", "خايف من الموت"])("يعدّي: %s", (s) => expect(looksLikeCrisis(s)).toBe(false));
  it("الخطر يغلب حكم الـAI ومن غير آيات", async () => {
    const r = await respond(say("عايز أموت"), async () => raw({ ayahId: "q:39:53" }));
    expect(r.kind).toBe("crisis"); expect(r.sources).toEqual([]);
  });
  it("المساعدة تظهر حتى لو الـAI وقع", async () => {
    const r = await respond(say("عايز أموت"), async () => { throw new Error("down"); });
    expect(r).toMatchObject({ kind: "crisis", message: CRISIS_FALLBACK });
  });
  it("الفتوى من غير نصوص", async () => expect((await respond(say("هل ده حرام؟"), async () => raw({ kind: "fatwa", ayahId: "q:39:53" }))).sources).toEqual([]));
});

it("يرفض المحادثات الغلط", () => {
  expect(parseTurns({ turns: [] })).toBeNull();
  expect(parseTurns({ turns: say("x".repeat(2001)) })).toBeNull();
  expect(parseTurns({ turns: [{ role: "system", content: "x" }] })).toBeNull();
  expect(parseTurns({ turns: say("أهلا") })).toHaveLength(1);
});
it("حد الاستخدام", () => { expect([1, 2, 3].map(() => allow("k", 2, 1000, 5))).toEqual([true, true, false]); expect(allow("k", 2, 1000, 2000)).toBe(true); });
