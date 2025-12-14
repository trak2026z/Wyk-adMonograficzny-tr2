'use client';

import { useState } from 'react';
import { api } from '../../lib/api';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');

  async function submit() {
    setMsg('');
    try {
      const res = await api('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem('token', res.token);
      setMsg('OK. Token zapisany. Wejdź na /');
    } catch (e: any) {
      setMsg(e.message);
    }
  }

  return (
    <main style={{ maxWidth: 500, margin: '40px auto', fontFamily: 'system-ui' }}>
      <h1>Register</h1>
      <input placeholder="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <br /><br />
      <input placeholder="password (min 6)" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <br /><br />
      <button onClick={submit}>Create account</button>
      <p>{msg}</p>
      <p><a href="/">Home</a></p>
    </main>
  );
}
