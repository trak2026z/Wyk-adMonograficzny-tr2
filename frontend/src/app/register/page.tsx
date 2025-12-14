"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export default function RegisterPage() {
  const r = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setOk(null);

    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) throw new Error(await res.text());
      setOk("Konto utworzone. Zaloguj się.");
      setTimeout(() => r.push("/login"), 700);
    } catch (e: any) {
      setErr(e?.message || "Błąd rejestracji");
    }
  }

  return (
    <div className="card">
      <h2>Rejestracja</h2>
      <p className="muted">Hasło min. 6 znaków.</p>

      <form onSubmit={onSubmit} className="row" style={{ marginTop: 10 }}>
        <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input placeholder="Hasło" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button type="submit">Utwórz konto</button>
      </form>

      {err && <p className="error">{err}</p>}
      {ok && <p style={{ color: "#86efac" }}>{ok}</p>}

      <div className="hr" />
      <a href="/login">Masz konto? Logowanie</a>
    </div>
  );
}
