import type { Metadata, Viewport } from "next";
import "@fontsource-variable/readex-pro/index.css";
import "@fontsource/amiri-quran/index.css";
import "@fontsource/amiri/arabic-400.css";
import "./globals.css";

export const metadata: Metadata = { title: "سكينة", description: "احكي اللي جواك، ولاقي آية قريبة من اللي أنت فيه.", robots: { index: false } };
export const viewport: Viewport = { themeColor: "#13223D", interactiveWidget: "resizes-content" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="ar" dir="rtl"><body>{children}</body></html>;
}
