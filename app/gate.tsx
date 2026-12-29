"use client";
import { useState } from "react";

export default function Gate() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const r = await fetch("/api/enter", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code }) });
      if (r.ok) return location.reload();
      setError((await r.json()).error);
    } catch { setError("مفيش اتصال بالإنترنت. راجعه وجرّب تاني."); }
    setBusy(false);
  }
  return (
    <main className="gate">
      <form onSubmit={submit}>
        <h1>سكينة</h1>
        <p>التطبيق لسه في التجربة. اكتب الكود اللي وصلك.</p>
        <label htmlFor="code">كود الدخول</label>
        <input id="code" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" autoCapitalize="none" dir="ltr" required />
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? "ثانية واحدة" : "ادخل"}</button>
      </form>
    </main>
  );
}
