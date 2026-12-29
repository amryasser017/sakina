export type Ayah = { type: "ayah"; id: string; surah: string; ayah: number; text: string; tafsir: string; url: string };
export type Hadith = { type: "hadith"; id: string; text: string; attribution: string; grade: string; explanation: string; url: string };
export type Source = Ayah | Hadith;
export type Kind = "reply" | "ask" | "crisis" | "fatwa";
export type Reply = { kind: Kind; message: string; connection: string; sources: Source[] };
export type Turn = { role: "user" | "assistant"; content: string };
