import { createHmac, timingSafeEqual } from "node:crypto";
export const COOKIE = "sakina_pass";
export const tokenFor = (code: string) => createHmac("sha256", code).update("sakina-v1").digest("hex");
const same = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};
// من غير ACCESS_CODE الباب مقفول: محدش يصرف من رصيدك بالغلط.
export const validCode = (code: string) => { const c = process.env.ACCESS_CODE; return !!c && same(tokenFor(code), tokenFor(c)); };
export const validPass = (pass?: string) => { const c = process.env.ACCESS_CODE; return !!c && !!pass && same(pass, tokenFor(c)); };
