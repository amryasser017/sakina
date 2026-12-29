import type { Turn } from "./types";
export const MAX_CHARS = 2000;
/** يتحقق من المحادثة الجاية من المتصفح، وياخد آخر 16 رسالة بس. */
export function parseTurns(body: unknown): Turn[] | null {
  const list = (body as { turns?: unknown })?.turns;
  if (!Array.isArray(list) || !list.length || list.length > 400) return null;
  const turns = list.slice(-16).map((t) => ({ role: t?.role, content: typeof t?.content === "string" ? t.content.trim() : "" }));
  while (turns.length && turns[0].role !== "user") turns.shift();
  const ok = turns.length > 0 && turns.at(-1)!.role === "user" &&
    turns.every((t, i) => t.role === (i % 2 ? "assistant" : "user") && t.content && t.content.length <= (t.role === "user" ? MAX_CHARS : 6000));
  return ok ? (turns as Turn[]) : null;
}
/** أرقام النصوص اللي ظهرت في محادثات قبل كده على نفس الجهاز. */
export function parseRecent(body: unknown): Set<string> {
  const r = (body as { recent?: unknown })?.recent;
  return new Set(Array.isArray(r) ? r.filter((x): x is string => typeof x === "string" && /^[qh]:\d+(:\d+)?$/.test(x)).slice(0, 40) : []);
}
