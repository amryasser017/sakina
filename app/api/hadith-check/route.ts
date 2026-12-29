import { NextResponse } from "next/server";
import { hadithFor } from "@/lib/hadith";
import { topics } from "@/lib/library";
import { allow, ipOf } from "@/lib/limit";

export const maxDuration = 60;
/** فحص سريع: هل الأحاديث بتوصل للموضوع ده؟ مثال: /api/hadith-check?topic=الكدب */
export async function GET(req: Request) {
  if (!allow(`check:${ipOf(req)}`, 30, 600_000)) return NextResponse.json({ error: "استنى شوية" }, { status: 429 });
  const topic = new URL(req.url).searchParams.get("topic") ?? "الكدب";
  if (!(topic in topics)) return NextResponse.json({ error: "موضوع مش موجود", topics: Object.keys(topics) }, { status: 404 });
  const found = await hadithFor([topic], new Set());
  return NextResponse.json({ topic, count: found.length, hadith: found.map((h) => ({ id: h.id, attribution: h.attribution, start: h.text.slice(0, 170) })) });
}
