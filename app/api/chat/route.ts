import Anthropic from "@anthropic-ai/sdk";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { COOKIE, validPass } from "@/lib/auth";
import { respond } from "@/lib/companion";
import { allow, ipOf } from "@/lib/limit";
import { looksLikeCrisis, CRISIS_FALLBACK } from "@/lib/safety";
import { parseRecent, parseTurns } from "@/lib/turns";

export const maxDuration = 180;
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  if (!validPass((await cookies()).get(COOKIE)?.value)) return fail("محتاج تدخل الكود تاني.", 401);
  const body = await req.json().catch(() => null);
  const turns = parseTurns(body);
  if (!turns) return fail("الرسالة فاضية أو أطول من 2000 حرف. قصّرها وجرّب تاني.", 400);
  const crisis = () => NextResponse.json({ kind: "crisis", message: CRISIS_FALLBACK, connection: "", sources: [] });
  const flagged = turns.some((t) => t.role === "user" && looksLikeCrisis(t.content));
  if (!allow(`chat:${ipOf(req)}`, 40, 3_600_000)) return flagged ? crisis() : fail("وصلت لحد الرسايل في الساعة دي. ارجع بعد شوية.", 429);
  if (!process.env.ANTHROPIC_API_KEY) return flagged ? crisis() : fail("التطبيق لسه ما اتجهزش: ناقص ANTHROPIC_API_KEY في إعدادات Vercel.", 503);
  try {
    return NextResponse.json(await respond(turns, parseRecent(body)));
  } catch (e) {
    // نسجّل نوع الخطأ بس، من غير أي كلام للمستخدم
    console.error("chat_failed", e instanceof Anthropic.APIError ? `${e.status} ${e.type}` : e instanceof Error ? e.name : "unknown");
    return fail("الرد ما وصلش. كلامك لسه موجود، دوس إرسال تاني.", 502);
  }
}
