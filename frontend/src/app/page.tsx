"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, buildQueryString } from "../lib/api";

type TaskStatus = "TODO" | "DOING" | "DONE";
type TaskPriority = "LOW" | "MEDIUM" | "HIGH";

type Task = {
  id: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  dueDate?: string | null;
  createdAt: string;
  priority: TaskPriority;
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
  const router = useRouter();

  const [email, setEmail] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

 
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [tags, setTags] = useState("");


  const [q, setQ] = useState("");
  const [fStatus, setFStatus] = useState<string>("");
  const [fPriority, setFPriority] = useState<string>("");
  const [fArchived, setFArchived] = useState<string>("false");
  const [sort, setSort] = useState<string>("priority");
  const [order, setOrder] = useState<"asc" | "desc">("desc");

  const [tasks, setTasks] = useState<Task[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.readAt).length,
    [notifications]
  );

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("email");
    router.push("/login");
  }

  async function loadAll() {
    setErr(null);
    try {
      const query = buildQueryString({
        q,
        status: fStatus || undefined,
        priority: fPriority || undefined,
        archived: fArchived,
        sort,
        order,
      });

      const tasksRes = await apiFetch(`/tasks${query}`);
      if (!tasksRes.ok) throw new Error(await tasksRes.text());
      const tasksData = (await tasksRes.json()) as Task[];

      const notifRes = await apiFetch("/notifications");
      if (!notifRes.ok) throw new Error(await notifRes.text());
      const notifData = (await notifRes.json()) as Notification[];

      setTasks(tasksData);
      setNotifications(notifData);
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

      const res = await apiFetch("/tasks", {
        method: "POST",
        body: JSON.stringify({
          title,
          description: description || undefined,
          dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
          priority,
          tags: tagArr,
        }),
      });

      if (!res.ok) throw new Error(await res.text());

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

  async function setStatus(id: string, status: TaskStatus) {
    setErr(null);
    try {
      const res = await apiFetch(`/tasks/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error(await res.text());
      await loadAll();
    } catch (e: any) {
      setErr(e?.message || "Błąd zmiany statusu");
    }
  }

  async function toggleArchive(t: Task) {
    setErr(null);
    try {
      const path = t.archived ? `/tasks/${t.id}/unarchive` : `/tasks/${t.id}/archive`;
      const res = await apiFetch(path, { method: "PATCH" });
      if (!res.ok) throw new Error(await res.text());
      await loadAll();
    } catch (e: any) {
      setErr(e?.message || "Błąd archiwizacji");
    }
  }

  async function removeTask(id: string) {
    setErr(null);
    try {
      const res = await apiFetch(`/tasks/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(await res.text());
      await loadAll();
    } catch (e: any) {
      setErr(e?.message || "Błąd usuwania");
    }
  }

  async function markRead(id: string) {
    setErr(null);
    try {
      const res = await apiFetch(`/notifications/${id}/read`, { method: "PATCH" });
      if (!res.ok) throw new Error(await res.text());
      await loadAll();
    } catch (e: any) {
      setErr(e?.message || "Błąd oznaczania jako przeczytane");
    }
  }

  useEffect(() => {
    const token = localStorage.getItem("token");
    const em = localStorage.getItem("email");
    if (!token) router.push("/login");
    setEmail(em);
    loadAll();
   
  }, []);

  return (
    <div className="page-root">
      {}
      <div className="nav">
        <div className="brand">StudyMate</div>
        <div className="navRight">
          <span className="badge">{email || "zalogowany"}</span>
          <span className="badge">Nieprzeczytane: {unreadCount}</span>
          <button className="btnGhost" onClick={() => router.push("/register")}>
            Register
          </button>
          <button className="btnGhost" onClick={() => router.push("/login")}>
            Login
          </button>
          <button className="btnDanger" onClick={logout}>
            Wyloguj
          </button>
        </div>
      </div>

      <main className="main">
        {err && (
          <div className="card card-error">
            <p>{err}</p>
          </div>
        )}

        {}
        <section className="card">
          <h2>Nowe zadanie</h2>
          <div className="grid2">
            <input
              className="input"
              placeholder="Tytuł"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <input
              className="input"
              type="datetime-local"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
          <div className="grid2">
            <select
              className="input"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
            >
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
            </select>
            <button className="btnPrimary" onClick={createTask} disabled={!title}>
              Dodaj
            </button>
          </div>
          <textarea
            className="input"
            placeholder="Opis (opcjonalnie)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <input
            className="input"
            placeholder="Tagi: np. uczelnia, projekt, pilne"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
          />
        </section>

        {}
        <section className="card">
          <h2>Filtry</h2>
          <div className="grid4">
            <input
              className="input"
              placeholder="Szukaj (q)..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <select
              className="input"
              value={fStatus}
              onChange={(e) => setFStatus(e.target.value)}
            >
              <option value="">Status: wszystkie</option>
              <option value="TODO">TODO</option>
              <option value="DOING">DOING</option>
              <option value="DONE">DONE</option>
            </select>
            <select
              className="input"
              value={fPriority}
              onChange={(e) => setFPriority(e.target.value)}
            >
              <option value="">Priorytet: wszystkie</option>
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
            </select>
            <select
              className="input"
              value={fArchived}
              onChange={(e) => setFArchived(e.target.value)}
            >
              <option value="false">Tylko aktywne</option>
              <option value="true">Tylko archiwalne</option>
              <option value="">Wszystkie</option>
            </select>
          </div>
          <div className="grid3">
            <select
              className="input"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="priority">Sort: priority</option>
              <option value="createdAt">Sort: createdAt</option>
              <option value="dueDate">Sort: dueDate</option>
            </select>
            <select
              className="input"
              value={order}
              onChange={(e) => setOrder(e.target.value as "asc" | "desc")}
            >
              <option value="desc">Order: desc</option>
              <option value="asc">Order: asc</option>
            </select>
            <button className="btnPrimary" onClick={loadAll}>
              Zastosuj
            </button>
          </div>
        </section>

        {}
        <section className="card">
          <h2>Zadania</h2>
          {tasks.length === 0 && <p>Brak zadań.</p>}
          {tasks.map((t) => (
            <div key={t.id} className="taskRow">
              <div className="taskMain">
                <div className="taskTitle">{t.title}</div>
                <div className="taskMeta">
                  due: {fmt(t.dueDate)} | created: {fmt(t.createdAt)}
                </div>
                {t.description && (
                  <div className="taskDesc">{t.description}</div>
                )}
                {t.tags?.length > 0 && (
                  <div className="taskTags">
                    {t.tags.map((tag) => (
                      <span key={tag} className="tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="taskControls">
                <div className="taskBadges">
                  <span className="badgeStatus">{t.status}</span>
                  <span className="badgePriority">{t.priority}</span>
                  <span className="badgeArch">{t.archived ? "ARCHIVE" : "ACTIVE"}</span>
                </div>
                <div className="taskButtons">
                  <button
                    className="btnSmall"
                    onClick={() => setStatus(t.id, "TODO")}
                  >
                    TODO
                  </button>
                  <button
                    className="btnSmall"
                    onClick={() => setStatus(t.id, "DOING")}
                  >
                    DOING
                  </button>
                  <button
                    className="btnSmall"
                    onClick={() => setStatus(t.id, "DONE")}
                  >
                    DONE
                  </button>
                  <button className="btnSmall" onClick={() => toggleArchive(t)}>
                    {t.archived ? "Przywróć" : "Archiwizuj"}
                  </button>
                  <button
                    className="btnDangerSmall"
                    onClick={() => removeTask(t.id)}
                  >
                    Usuń
                  </button>
                </div>
              </div>
            </div>
          ))}
        </section>

        {}
        <section className="card">
          <h2>Powiadomienia</h2>
          {notifications.length === 0 && <p>Brak powiadomień.</p>}
          {notifications.map((n) => (
            <div key={n.id} className="notifRow">
              <div>
                <div className="notifMsg">{n.message}</div>
                <div className="notifMeta">[{fmt(n.createdAt)}]</div>
              </div>
              <div>
                {!n.readAt && (
                  <button
                    className="btnSmall"
                    onClick={() => markRead(n.id)}
                  >
                    Oznacz jako przeczytane
                  </button>
                )}
              </div>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
