'use client';

import { useEffect, useState } from 'react';
import { api } from '../lib/api';

type Task = { id: string; title: string; description?: string; dueDate?: string; status: 'TODO'|'DOING'|'DONE' };

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState('');
  const [notif, setNotif] = useState<any[]>([]);

  async function load() {
    setError('');
    try {
      const t = await api('/tasks');
      setTasks(t);
      const n = await api('/notifications');
      setNotif(n);
    } catch (e: any) {
      setError('Brak sesji. Przejdź do /login');
    }
  }

  useEffect(() => { load(); }, []);

  async function addTask() {
    setError('');
    try {
      await api('/tasks', {
        method: 'POST',
        body: JSON.stringify({ title, dueDate: dueDate ? new Date(dueDate).toISOString() : undefined }),
      });
      setTitle('');
      setDueDate('');
      await load();
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function setStatus(id: string, status: Task['status']) {
    await api(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    await load();
  }

  async function del(id: string) {
    await api(`/tasks/${id}`, { method: 'DELETE' });
    await load();
  }

  return (
    <main style={{ maxWidth: 900, margin: '40px auto', fontFamily: 'system-ui' }}>
      <h1>StudyMate</h1>
      <p>
        <a href="/register">Register</a> | <a href="/login">Login</a>
      </p>

      {error && <p style={{ color: 'crimson' }}>{error}</p>}

      <section style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <input placeholder="Nowe zadanie" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input type="datetime-local" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        <button onClick={addTask}>Dodaj</button>
      </section>

      <h2 style={{ marginTop: 30 }}>Zadania</h2>
      <ul>
        {tasks.map(t => (
          <li key={t.id} style={{ marginBottom: 10 }}>
            <b>{t.title}</b> — {t.status}
            {t.dueDate ? ` | due: ${new Date(t.dueDate).toLocaleString()}` : ''}
            <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
              <button onClick={() => setStatus(t.id, 'TODO')}>TODO</button>
              <button onClick={() => setStatus(t.id, 'DOING')}>DOING</button>
              <button onClick={() => setStatus(t.id, 'DONE')}>DONE</button>
              <button onClick={() => del(t.id)}>Usuń</button>
            </div>
          </li>
        ))}
      </ul>

      <h2 style={{ marginTop: 30 }}>Powiadomienia</h2>
      <ul>
        {notif.map(n => (
          <li key={n.id}>{new Date(n.createdAt).toLocaleString()} — {n.message}</li>
        ))}
      </ul>
    </main>
  );
}
