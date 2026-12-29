import { afterEach, describe, expect, it, vi } from "vitest";
import ayat from "@/data/ayat.json";
import { describes, HARM_LINE, needsHarmLine, respond, SCHOLAR, seenIn, softens, type Choice, type Deps, type Understanding } from "@/lib/companion";
import { quotesScripture } from "@/lib/guard";
import { hadithFor, isSahihayn, isUsable } from "@/lib/hadith";
import { ayatFor, freshAyat, topics } from "@/lib/library";
import { allow } from "@/lib/limit";
import { looksLikeCrisis, CRISIS_FALLBACK } from "@/lib/safety";
import { joinSpeech, repairAyah } from "@/lib/speech";
import { parseRecent, parseTurns } from "@/lib/turns";
import type { Hadith } from "@/lib/types";

const say = (content: string) => [{ role: "user" as const, content }];
const H: Hadith = { type: "hadith", id: "h:1", topic: "الكدب", text: "نص", attribution: "متفق عليه", grade: "صحيح", explanation: "شرح", url: "" };
const deps = (u: Partial<Understanding>, c: Partial<Choice> = {}, o: Partial<Deps> = {}): Deps => ({
  understand: async () => ({ kind: "reply", stance: "pain", repentant: false, message: "", topics: ["التوبة والذنب"], ...u }),
  choose: async () => ({ message: "باين إن اليوم كان تقيل عليك.", ayahIds: [], hadithId: "", connection: "الباب مفتوح.", ...c }),
  hadith: async () => [H], ...o,
});

describe("المكتبة", () => {
  it("كل آية كاملة، ومفيش تنوين مفصول ولا علامة حزب", () => {
    expect(Object.keys(ayat).length).toBeGreaterThan(400);
    for (const [k, a] of Object.entries(ayat)) {
      for (const v of [a.surah, a.text, a.tafsir, a.plain]) expect(v, k).toBeTruthy();
      expect(a.text, k).not.toMatch(/[\u064B-\u0652\u08F0-\u08F2] [اى][\u06D6-\u06DC]?( |$)|[*\u06DE\u200F]/);
    }
  });
  it("كل موضوع فيه آيات موجودة فعلًا", () => { for (const [n, t] of Object.entries(topics)) { expect(t.ayat.length, n).toBeGreaterThan(2); for (const a of t.ayat) expect(ayat, `${n} ${a}`).toHaveProperty([a]); } });
  it("كلمات البحث من 3 حروف (شرط الموقع)", () => { for (const [n, t] of Object.entries(topics)) for (const p of t.hadithPhrases) expect(p.length, n).toBeGreaterThanOrEqual(3); });
  it("ما يكررش آية ظهرت", () => expect(ayatFor(["التوبة والذنب"], new Set(["q:39:53"])).some((a) => a.id === "q:39:53")).toBe(false));
  it("يعرف اللي ظهر", () => expect([...seenIn([{ role: "assistant", content: "x\n[اتعرض: q:39:53، h:65]" }])]).toEqual(["q:39:53", "h:65"]));
});

describe("الأحاديث", () => {
  const row = (o = {}) => ({ id: "1", title: "الصدق", hadeeth: "عليكم بالصدق", attribution: "متفق عليه", grade: "صحيح", explanation: "شرح", ...o });
  afterEach(() => vi.unstubAllGlobals());
  it.each(["متفق عليه", "رواه البخاري", "رواه مسلم", "[متفق عليه]", "رواه البخاري ومسلم", "متفق عليه، واللفظ لمسلم"])("يقبل: %s", (attribution) => expect(isSahihayn({ attribution, grade: "[صحيح]" })).toBe(true));
  it.each([["رواه الترمذي", "صحيح"], ["رواه البخاري في الأدب المفرد", "صحيح"], ["رواه البخاري معلقا", "صحيح"], ["متفق عليه", "ضعيف"], ["رواه أبو داود", "حسن"], ["رواه مسلم في مقدمته", "صحيح"], ["رواه البخاري.\nملحوظة:\nرواه الخرائطي", "صحيح"]])("يرفض: %s %s", (attribution, grade) => expect(isSahihayn({ attribution, grade })).toBe(false));
  it("يستبعد النصوص المؤذية", () => expect(isUsable(row({ hadeeth: "فأخذ سكينًا فحزَّ بها يده" }))).toBe(false));
  it("يجيب من الـAPI ويفلتر", async () => {
    vi.stubGlobal("fetch", async (u: string) => Response.json(u.includes("/search/") ? [{ id: "1", title: "ذم الكذب" }, { id: "9", title: "حاجة تانية" }] : u.includes("/list/") ? { data: [{ id: "2", title: "x" }] } : [row(), row({ id: "2", attribution: "رواه الترمذي" })]));
    const r = await hadithFor(["الكدب"], new Set());
    expect(r.map((h) => h.id)).toEqual(["h:1"]); expect(r[0].text).toBe("عليكم بالصدق");
  });
  it("الموقع واقع = مفيش حديث، والرد يكمل", async () => { vi.stubGlobal("fetch", async () => { throw new Error("down"); }); expect(await hadithFor(["الكدب"], new Set())).toEqual([]); });
});

describe("منع كتابة النصوص من الـAI", () => {
  it.each(["ربنا قريب، لا تقنطوا من رحمة الله إن الله يغفر الذنوب", "قال رسول الله كذا", "زي ما ربنا قال ﴿كذا﴾", "وفي الحديث إن الصبر حلو"])("يمسك: %s", (s) => expect(quotesScripture(s)).toBe(true));
  it.each(["باين إنك شايل كتير لوحدك، وده متعب فعلًا.", "إن شاء الله تلاقي حد يسمعك النهارده.", "رحمة ربنا واسعة، والباب لسه مفتوح ليك."])("يعدّي: %s", (s) => expect(quotesScripture(s)).toBe(false));
  it("يعيد المحاولة، ولو كرر يشيل الكلام", async () => {
    const choose = vi.fn(async () => ({ message: "قال رسول الله كذا", ayahIds: ["q:39:53"], hadithId: "", connection: "" }));
    const r = await respond(say("مخنوق"), new Set(), deps({}, {}, { choose }));
    expect(choose).toHaveBeenCalledTimes(2); expect(r.sources).toEqual([]); expect(r.message).not.toContain("رسول");
  });
  it("النص المعروض هو نص المكتبة حرفيًا، والرقم الوهمي يتشال", async () => {
    const r = await respond(say("عملت ذنب"), new Set(), deps({}, { ayahIds: ["q:39:53"], hadithId: "h:999" }));
    expect(r.sources.map((s) => s.text)).toEqual([ayat["39:53"].text]);
  });
  it("آية من درج تاني ما تعديش", async () => expect((await respond(say("ذنب"), new Set(), deps({}, { ayahIds: ["q:2:183"] }))).sources).toEqual([]));
  it("آية وحديث مع بعض", async () => expect((await respond(say("ذنب"), new Set(), deps({}, { ayahIds: ["q:39:53"], hadithId: "h:1" }))).sources).toHaveLength(2));
  it("الأحاديث وقعت، الآية تفضل", async () => expect((await respond(say("ذنب"), new Set(), deps({}, { ayahIds: ["q:39:53"] }, { hadith: async () => { throw new Error("x"); } }))).sources).toHaveLength(1));
});

describe("الأمان", () => {
  it.each(["عايز أموت", "أنا بفكر في الانتحار", "مش عايزة أعيش", "نفسي أخلص من حياتي", "هأذي نفسي", "بفكر أأذي نفسي", "I want to die"])("يمسك: %s", (s) => expect(looksLikeCrisis(s)).toBe(true));
  it.each(["هموت من الضحك", "جدي مات من شهر", "نفسي أنجح", "خايف من الموت"])("يعدّي: %s", (s) => expect(looksLikeCrisis(s)).toBe(false));
  it("الخطر يغلب حكم الـAI ومن غير آيات", async () => expect(await respond(say("عايز أموت"), new Set(), deps({}, { ayahIds: ["q:39:53"] }))).toMatchObject({ kind: "crisis", sources: [] }));
  it("المساعدة تظهر حتى لو الـAI وقع", async () => expect(await respond(say("عايز أموت"), new Set(), deps({}, {}, { understand: async () => { throw new Error("down"); } }))).toMatchObject({ kind: "crisis", message: CRISIS_FALLBACK }));
  it("نقاش الدين: نص ثابت، وكلام الـAI ما يظهرش", async () => expect(await respond(say("التعدد"), new Set(), deps({ kind: "scholar", message: "رأيي إن التعدد كذا" }))).toEqual({ kind: "scholar", message: SCHOLAR, connection: "", sources: [] }));
  it("موضوع مش في القائمة يتحول للعلماء", async () => expect((await respond(say("x"), new Set(), deps({ topics: ["موضوع وهمي"] }))).kind).toBe("scholar"));
});

describe("من غير تعاطف مع الغلط", () => {
  it.each(["إنك تقولها بالصراحة دي مش سهل", "أنا سامعك من غير ما أحكم عليك", "ومن حقك تسأل", "كويس إنك قلتها قبل ما تشرب"])("يمسك: %s", (t) => expect(softens(t)).toBe(true));
  it.each(["الزنا ذنب كبير، ولازم تقفل الطريق ده النهارده.", "باب التوبة مفتوح لو عايز ترجع."])("يعدّي: %s", (t) => expect(softens(t)).toBe(false));
  const soft = () => vi.fn().mockResolvedValueOnce({ message: "مش سهل تقول كده", ayahIds: [], hadithId: "", connection: "" }).mockResolvedValue({ message: "ده غلط، ابعد عنه.", ayahIds: ["q:17:32"], hadithId: "", connection: "" });
  it("يعيد الرد في الغلط", async () => { const choose = soft(); expect((await respond(say("بزني"), new Set(), deps({ stance: "wrong", topics: ["الزنا"] }, {}, { choose }))).message).toBe("ده غلط، ابعد عنه."); });
  it("والحنية تفضل مع الموجوع", async () => { const choose = soft(); await respond(say("أبويا مات"), new Set(), deps({ stance: "pain" }, {}, { choose })); expect(choose).toHaveBeenCalledTimes(1); });
});

describe("ردود أقصر وأدق", () => {
  const two = { ayahIds: ["q:39:53", "q:4:110"], hadithId: "h:1" };
  it("كذا آية ليها علاقة، بحد أقصى 3، ومعاهم الحديث", async () => {
    expect((await respond(say("ذنب"), new Set(), deps({}, two))).sources).toHaveLength(3);
    expect((await respond(say("ذنب"), new Set(), deps({}, { ayahIds: ["q:39:53", "q:4:110", "q:3:135", "q:25:70"], hadithId: "h:1" }))).sources).toHaveLength(4);
  });
  it("يشيل السطر اللي بيوصف النصوص", async () => {
    expect(describes("الآية الأولى عن الزنا نفسه، والتانية عن غض البصر")).toBe(true);
    expect(describes("الآية بتنهى عن الخيانة، والحديث بيذكر خيانة الأمانة")).toBe(true);
    expect(describes("رجوعك النهارده هو نفس اللي الآية بتدعيك ليه.")).toBe(false);
    expect((await respond(say("ذنب"), new Set(), deps({}, { ...two, connection: "الآية الأولى عن كذا" }))).connection).toBe("");
  });
  it("الجملة المحفوظة تتعاد", async () => { const choose = vi.fn().mockResolvedValue({ message: "ابدأ النهارده بخطوة واحدة: كلّمه.", ayahIds: [], hadithId: "", connection: "" }); await respond(say("x"), new Set(), deps({}, {}, { choose })); expect(choose).toHaveBeenCalledTimes(2); });
  it.each(["انا اكره والدي", "لا احب اهلي", "مش بحب ابويا"])("باب المساعدة مفتوح: %s", (t) => expect(needsHarmLine(t, ["الوالدين"], "كلّمه بهدوء.")).toBe(true));
  it.each([["بزعق لأمي", "الوالدين"], ["انا اكره صاحبي", "الصحاب"]])("ومش في غير مكانه: %s", (t, topic) => expect(needsHarmLine(t, [topic], "x")).toBe(false));
  it("تظهر مرة واحدة", async () => {
    const d = deps({ stance: "wrong", topics: ["الوالدين"] }), r = await respond(say("انا اكره والدي"), new Set(), d);
    expect(r.message).toContain(HARM_LINE);
    const again = await respond([...say("انا اكره والدي"), { role: "assistant", content: `${r.message}\n[اتعرض: q:17:23]` }, ...say("لسه بكره والدي")], new Set(), d);
    expect(again.message).not.toContain(HARM_LINE);
  });
});

describe("التكرار", () => {
  it("يبعد عن اللي ظهر في محادثات قديمة", () => expect(freshAyat(["التوبة والذنب"], new Set(), new Set(["q:39:53"])).some((a) => a.id === "q:39:53")).toBe(false));
  it("ولو البدائل قليلة يرجعله", () => expect(freshAyat(["القمار"], new Set(), new Set(["q:5:90"])).some((a) => a.id === "q:5:90")).toBe(true));
  it("الآية المباشرة موجودة وأول واحدة", () => { for (const [t, k] of [["الزنا", "17:32"], ["الكدب", "9:119"], ["الوالدين", "17:23"], ["الإدمان والمخدرات والخمر", "5:90"]]) expect(topics[t].ayat[0], t).toBe(k); });
  it("ينضّف القائمة الجاية من المتصفح", () => expect([...parseRecent({ recent: ["q:1:1", "x", 5, "h:9"] })]).toEqual(["q:1:1", "h:9"]));
});

describe("المايك", () => {
  it.each([[["انا", "انا مخنوق", "انا مخنوق جدا"], "انا مخنوق جدا"], [["بتوب وبرجع", "بتوب وبرجع"], "بتوب وبرجع"], [["انا تعبان", "ومخنوق"], "انا تعبان ومخنوق"]])("%j", (a, b) => expect(joinSpeech(a)).toBe(b));
  it("يصلّح المحفوظات القديمة", () => expect(repairAyah("وَزُلَفࣰ ا مِّنَ")).toBe("وَزُلَفࣰا مِّنَ"));
});

it("يرفض المحادثات الغلط", () => {
  expect(parseTurns({ turns: [] })).toBeNull();
  expect(parseTurns({ turns: say("x".repeat(2001)) })).toBeNull();
  expect(parseTurns({ turns: [{ role: "system", content: "x" }] })).toBeNull();
  expect(parseTurns({ turns: say("أهلا") })).toHaveLength(1);
});
it("حد الاستخدام", () => { expect([1, 2, 3].map(() => allow("k", 2, 1000, 5))).toEqual([true, true, false]); expect(allow("k", 2, 1000, 2000)).toBe(true); });
