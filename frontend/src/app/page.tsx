"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "./../lib/api";
import { useRouter } from "next/navigation";

type Task = {
  id: string;
  title: string;
  description?: string | null;
  status: "TODO" | "DOING" | "DONE";
  dueDate?: string | null;
  createdAt: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  tags: string[];
  archived: boolean;
};

type Notification = {
  id: string;
  message: string;
  createdAt: string;
  readAt?: string | null;
};

function fmt(dt?: string | null) {
  if (!dt) return "-";
  const d = new Date(dt);
  return d.toLocaleString();
}

export default function HomePage() {
  const r = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // create form
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<"LOW" | "MEDIUM" | "HIGH">("MEDIUM");
  const [tags, setTags] = useState("");

  // filters
  const [q, setQ] = useState("");
  const [fStatus, setFStatus] = useState<string>("");
  const [fPriority, setFPriority] = useState<string>("");
  const [fArchived, setFArchived] = useState<string>("false");
  const [sort, setSort] = useState<string>("createdAt");
  const [order, setOrder] = useState<"asc" | "desc">("desc");

  const [tasks, setTasks] = useState<Task[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.readAt).length, [notifications]);

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("email");
    r.push("/login");
  }

  async function loadAll() {
    setErr(null);
    try {
      const qs = new URLSearchParams();
      if (q) qs.set("q", q);
      if (fStatus) qs.set("status", fStatus);
      if (fPriority) qs.set("priority", fPriority);
      if (fArchived) qs.set("archived", fArchived);
      if (sort) qs.set("sort", sort);
      if (order) qs.set("order", order);

      const t = await apiFetch(`/tasks?${qs.toString()}`);
      const n = await apiFetch(`/notifications`);
      setTasks(t);
      setNotifications(n);
    } catch (e: any) {
      setErr(e?.message || "Błąd pobierania danych");
    }
  }

  async function createTask() {
    setErr(null);
    try {
      const tagArr = tags
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);

      await apiFetch(`/tasks`, {
        method: "POST",
        body: JSON.stringify({
          title,
          description: description || undefined,
          dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
          priority,
          tags: tagArr,
        }),
      });

      setTitle("");
      setDescription("");
      setDueDate("");
      setPriority("MEDIUM");
      setTags("");

      await loadAll();
    } catch (e: any) {
      setErr(e?.message || "Błąd dodawania zadania");
    }
  }

  async function setStatus(id: string, status: Task["status"]) {
    setErr(null);
    try {
      await apiFetch(`/tasks/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
      await loadAll();
    } catch (e: any) {
      setErr(e?.message || "Błąd zmiany statusu");
    }
  }

  async function toggleArchive(t: Task) {
    setErr(null);
    try {
      const path = t.archived ? `/tasks/${t.id}/unarchive` : `/tasks/${t.id}/archive`;
      await apiFetch(path, { method: "PATCH" });
      await loadAll();
    } catch (e: any) {
      setErr(e?.message || "Błąd archiwizacji");
    }
  }

  async function removeTask(id: string) {
    setErr(null);
    try {
      await apiFetch(`/tasks/${id}`, { method: "DELETE" });
      await loadAll();
    } catch (e: any) {
      setErr(e?.message || "Błąd usuwania");
    }
  }

  async function markRead(id: string) {
    setErr(null);
    try {
      await apiFetch(`/notifications/${id}/read`, { method: "PATCH" });
      await loadAll();
    } catch (e: any) {
      setErr(e?.message || "Błąd oznaczania jako przeczytane");
    }
  }

  useEffect(() => {
    const token = localStorage.getItem("token");
    const em = localStorage.getItem("email");
    if (!token) r.push("/login");
    setEmail(em);
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <div className="nav">
        <div className="brand">StudyMate</div>
        <div className="navRight">
          <span className="badge">{email || "zalogowany"}</span>
          <span className="badge">Nieprzeczytane: {unreadCount}</span>
          <button className="btnGhost" onClick={() => r.push("/register")}>Register</button>
          <button className="btnGhost" onClick={() => r.push("/login")}>Login</button>
          <button className="btnDanger" onClick={logout}>Wyloguj</button>
        </div>
      </div>

      {err && <div className="card"><p className="error">{err}</p></div>}

      <div className="card">
        <h3>Nowe zadanie</h3>
        <div className="row" style={{ marginTop: 10 }}>
          <input placeholder="Tytuł" value={title} onChange={(e) => setTitle(e.target.value)} />
          <input type="datetime-local" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          <select value={priority} onChange={(e) => setPriority(e.target.value as any)}>
            <option value="LOW">LOW</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="HIGH">HIGH</option>
          </select>
          <button onClick={createTask} disabled={!title.trim()}>
            Dodaj
          </button>
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <input placeholder="Tagi: np. uczelnia, projekt, pilne" value={tags} onChange={(e) => setTags(e.target.value)} />
          <textarea placeholder="Opis (opcjonalnie)" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
      </div>

      <div className="card">
        <h3>Filtry</h3>
        <div className="row" style={{ marginTop: 10 }}>
          <input placeholder="Szukaj (q)..." value={q} onChange={(e) => setQ(e.target.value)} />
          <select value={fStatus} onChange={(e) => setFStatus(e.target.value)}>
            <option value="">Status: wszystkie</option>
            <option value="TODO">TODO</option>
            <option value="DOING">DOING</option>
            <option value="DONE">DONE</option>
          </select>
          <select value={fPriority} onChange={(e) => setFPriority(e.target.value)}>
            <option value="">Priorytet: wszystkie</option>
            <option value="LOW">LOW</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="HIGH">HIGH</option>
          </select>
          <select value={fArchived} onChange={(e) => setFArchived(e.target.value)}>
            <option value="false">Tylko aktywne</option>
            <option value="true">Tylko archiwalne</option>
          </select>
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="createdAt">Sort: createdAt</option>
            <option value="dueDate">Sort: dueDate</option>
            <option value="priority">Sort: priority</option>
          </select>
          <select value={order} onChange={(e) => setOrder(e.target.value as any)}>
            <option value="desc">Order: desc</option>
            <option value="asc">Order: asc</option>
          </select>
          <button onClick={loadAll}>Zastosuj</button>
        </div>
      </div>

      <div className="card">
        <h3>Zadania</h3>
        <ul className="list" style={{ marginTop: 10 }}>
          {tasks.map((t) => (
            <li className="item" key={t.id}>
              <div className="itemTop">
                <div>
                  <div className="itemTitle">{t.title}</div>
                  <div className="muted">
                    due: {fmt(t.dueDate)} • created: {fmt(t.createdAt)}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
                  <span className={`badge ${t.status.toLowerCase()}`}>{t.status}</span>
                  <span className={`badge ${t.priority === "HIGH" ? "high" : t.priority === "LOW" ? "low" : "med"}`}>
                    {t.priority}
                  </span>
                  <span className="badge">{t.archived ? "ARCHIVED" : "ACTIVE"}</span>
                </div>
              </div>

              {t.description && <p className="muted" style={{ marginTop: 8 }}>{t.description}</p>}

              {t.tags?.length > 0 && (
                <div className="pills">
                  {t.tags.map((x, idx) => (
                    <span key={idx} className="tag">#{x}</span>
                  ))}
                </div>
              )}

              <div className="row" style={{ marginTop: 10 }}>
                <button onClick={() => setStatus(t.id, "TODO")}>TODO</button>
                <button onClick={() => setStatus(t.id, "DOING")}>DOING</button>
                <button onClick={() => setStatus(t.id, "DONE")}>DONE</button>
                <button className="btnGhost" onClick={() => toggleArchive(t)}>
                  {t.archived ? "Przywróć" : "Archiwizuj"}
                </button>
                <button className="btnDanger" onClick={() => removeTask(t.id)}>Usuń</button>
              </div>
            </li>
          ))}
          {tasks.length === 0 && <p className="muted">Brak zadań dla wybranych filtrów.</p>}
        </ul>
      </div>

      <div className="card">
        <h3>Powiadomienia</h3>
        <ul className="list" style={{ marginTop: 10 }}>
          {notifications.map((n) => (
            <li className="item" key={n.id}>
              <div className="itemTop">
                <div>
                  <div className="itemTitle">{n.message}</div>
                  <div className="muted">{fmt(n.createdAt)}</div>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span className="badge">{n.readAt ? "READ" : "UNREAD"}</span>
                  {!n.readAt && (
                    <button className="btnGhost" onClick={() => markRead(n.id)}>
                      Oznacz jako przeczytane
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
          {notifications.length === 0 && <p className="muted">Brak powiadomień.</p>}
        </ul>
      </div>
    </>
  );
}
