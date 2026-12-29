import { NextResponse } from "next/server";
import { COOKIE, tokenFor, validCode } from "@/lib/auth";
import { allow, ipOf } from "@/lib/limit";

export async function POST(req: Request) {
  if (!process.env.ACCESS_CODE) return NextResponse.json({ error: "التطبيق لسه ما اتجهزش: ناقص ACCESS_CODE في إعدادات Vercel." }, { status: 503 });
  if (!allow(`enter:${ipOf(req)}`, 10, 600_000)) return NextResponse.json({ error: "محاولات كتير. جرّب بعد 10 دقايق." }, { status: 429 });
  const { code } = await req.json().catch(() => ({}));
  if (typeof code !== "string" || !validCode(code.trim())) return NextResponse.json({ error: "الكود مش صحيح. راجعه وجرّب تاني." }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, tokenFor(code.trim()), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 60 });
  return res;
}
