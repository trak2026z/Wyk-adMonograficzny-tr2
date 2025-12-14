"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export default function LoginPage() {
  const r = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      localStorage.setItem("token", data.token);
      localStorage.setItem("email", data.email || email);
      r.push("/");
    } catch (e: any) {
      setErr(e?.message || "Błąd logowania");
    }
  }

  return (
    <div className="card">
      <h2>Logowanie</h2>
      <p className="muted">Zaloguj się, aby zarządzać zadaniami.</p>

      <form onSubmit={onSubmit} className="row" style={{ marginTop: 10 }}>
        <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input placeholder="Hasło" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button type="submit">Zaloguj</button>
      </form>

      {err && <p className="error">{err}</p>}

      <div className="hr" />
      <a href="/register">Nie masz konta? Rejestracja</a>
    </div>
  );
}
