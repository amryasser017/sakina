type Common = { id: string; text: string; url: string; topic: string };
export type Ayah = Common & { type: "ayah"; surah: string; ayah: number; tafsir: string };
export type Hadith = Common & { type: "hadith"; attribution: string; grade: string; explanation: string };
export type Source = Ayah | Hadith;
export type Kind = "reply" | "ask" | "crisis" | "scholar";
export type Reply = { kind: Kind; message: string; connection: string; sources: Source[] };
export type Turn = { role: "user" | "assistant"; content: string };
