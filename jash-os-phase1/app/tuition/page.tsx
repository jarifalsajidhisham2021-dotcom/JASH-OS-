
"use client";

import { useEffect, useMemo, useState } from "react";

type Session = {
  id: string;
  student: string;
  subject: string;
  type: "weekly" | "once";
  days: string[];
  date: string;
  start: string;
  end: string;
  location: string;
  notes: string;
};

const KEY = "jash-tuition-timetable-v1";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const emptyForm = {
  student: "",
  subject: "",
  type: "weekly" as "weekly" | "once",
  days: [] as string[],
  date: new Date().toISOString().slice(0, 10),
  start: "16:00",
  end: "17:00",
  location: "",
  notes: "",
};

export default function TuitionPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [view, setView] = useState<"week" | "list">("week");
  const [search, setSearch] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) setSessions(JSON.parse(saved));
    } catch {
      setSessions([]);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) {
      localStorage.setItem(KEY, JSON.stringify(sessions));
    }
  }, [sessions, loaded]);

  const openNew = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (session: Session) => {
    setEditing(session.id);
    setForm({
      student: session.student,
      subject: session.subject,
      type: session.type,
      days: session.days,
      date: session.date,
      start: session.start,
      end: session.end,
      location: session.location,
      notes: session.notes,
    });
    setShowForm(true);
  };

  const saveSession = () => {
    if (
      !form.student.trim() ||
      !form.subject.trim() ||
      !form.start ||
      !form.end
    ) {
      alert("Please enter the student, subject and session times.");
      return;
    }

    if (form.end <= form.start) {
      alert("End time must be later than start time.");
      return;
    }

    if (form.type === "weekly" && form.days.length === 0) {
      alert("Select at least one weekday.");
      return;
    }

    if (form.type === "once" && !form.date) {
      alert("Select the tuition date.");
      return;
    }

    const item: Session = {
      ...form,
      id: editing || crypto.randomUUID(),
    };

    setSessions((old) =>
      editing
        ? old.map((s) => (s.id === editing ? item : s))
        : [...old, item]
    );

    setShowForm(false);
    setEditing(null);
    setForm(emptyForm);
  };

  const deleteSession = (id: string) => {
    if (confirm("Delete this tuition session?")) {
      setSessions((old) => old.filter((s) => s.id !== id));
    }
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase();

    return sessions.filter(
      (s) =>
        s.student.toLowerCase().includes(q) ||
        s.subject.toLowerCase().includes(q)
    );
  }, [sessions, search]);

  const weeklyCount = sessions.filter((s) => s.type === "weekly").length;
  const oneTimeCount = sessions.filter((s) => s.type === "once").length;

  const todayIndex = (new Date().getDay() + 6) % 7;
  const todayName = DAYS[todayIndex];

  const sessionsForDay = (day: string) =>
    filtered
      .filter((s) =>
        s.type === "weekly"
          ? s.days.includes(day)
          : new Date(s.date + "T12:00:00").toLocaleDateString("en-US", {
              weekday: "long",
            }) === day
      )
      .sort((a, b) => a.start.localeCompare(b.start));

  const formatTime = (time: string) => {
    const [h, m] = time.split(":").map(Number);
    const suffix = h >= 12 ? "PM" : "AM";
    return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
  };

  const styles = `
    .tuition {
      min-height: 100vh;
      background: var(--bg);
      color: var(--text);
      padding: 32px;
      font-family: Arial, sans-serif;
      transition: background .2s, color .2s;
    }

    .tuition * {
      box-sizing: border-box;
    }

    .tuition .muted {
      color: var(--muted);
    }

    .tuition .panel {
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 17px;
      padding: 20px;
    }

    .tuition button {
      cursor: pointer;
      border: 0;
      border-radius: 10px;
      padding: 10px 15px;
      font-weight: 600;
      transition: filter .2s, background .2s;
    }

    .tuition button:hover {
      filter: brightness(1.12);
    }

    .tuition .primary {
      background: var(--accent);
      color: white;
    }

    .tuition .secondary {
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--text);
    }

    .tuition input,
    .tuition select,
    .tuition textarea {
      width: 100%;
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--text);
      padding: 11px;
      border-radius: 9px;
      margin-top: 6px;
      font-family: inherit;
      font-size: 13px;
    }

    .tuition input:focus,
    .tuition select:focus,
    .tuition textarea:focus {
      outline: none;
      border-color: var(--accent2);
    }

    .tuition select option {
      background: var(--panel);
      color: var(--text);
    }

    .tuition label {
      display: block;
      font-size: 13px;
      color: var(--muted);
      margin-bottom: 14px;
    }

    .tuition .day {
      min-width: 0;
    }

    .tuition .session {
      background: var(--bg);
      border: 1px solid var(--border);
      border-left: 3px solid var(--accent2);
      border-radius: 9px;
      padding: 11px;
      margin-top: 9px;
    }

    .tuition .session-time {
      color: var(--accent2);
    }

    .tuition .session-subject {
      color: var(--muted);
    }

    .tuition .overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, .72);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 18px;
      z-index: 50;
    }

    .tuition .modal {
      width: min(560px, 100%);
      max-height: 90vh;
      overflow: auto;
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 24px;
      color: var(--text);
    }

    .tuition .days {
      display: flex;
      flex-wrap: wrap;
      gap: 7px;
      margin-top: 8px;
    }

    .tuition .daypick {
      background: var(--bg);
      color: var(--muted);
      border: 1px solid var(--border);
    }

    .tuition .daypick.active {
      background: var(--accent);
      color: white;
      border-color: var(--accent);
    }

    .tuition .today-column {
      background: var(--panel);
      border: 1px solid var(--accent);
    }

    .tuition .normal-column {
      background: var(--bg);
      border: 1px solid var(--border);
    }

    .tuition .list-item {
      padding: 14px 0;
      border-bottom: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      gap: 12px;
      align-items: center;
    }

    .tuition .list-time {
      color: var(--accent2);
      font-size: 12px;
      margin-top: 5px;
    }

    @media(max-width: 700px) {
      .tuition {
        padding: 18px 12px;
      }

      .tuition .weekgrid {
        grid-template-columns: 1fr !important;
      }

      .tuition .stats {
        grid-template-columns: 1fr 1fr !important;
      }
    }

    @media(max-width: 480px) {
      .tuition .list-item {
        align-items: flex-start;
        flex-direction: column;
      }
    }
  `;

  if (!loaded) {
    return <div className="tuition">Loading timetable...</div>;
  }

  return (
    <main className="tuition">
      <style>{styles}</style>

      <div style={{ maxWidth: 1250, margin: "0 auto" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 15,
            flexWrap: "wrap",
          }}
        >
          <div>
            <div
              className="muted"
              style={{ fontSize: 12, letterSpacing: 2 }}
            >
              JASH OS / DAILY MANAGEMENT
            </div>

            <h1 style={{ fontSize: 30, margin: "9px 0" }}>
              Tuition Timetable
            </h1>

            <p className="muted">
              Manage your students and teaching schedule.
            </p>
          </div>

          <button className="primary" onClick={openNew}>
            ＋ Add tuition
          </button>
        </div>

        <div
          className="stats"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3,1fr)",
            gap: 14,
            margin: "25px 0",
          }}
        >
          <div className="panel">
            <div className="muted">Total sessions</div>
            <div style={{ fontSize: 29, fontWeight: 700, marginTop: 8 }}>
              {sessions.length}
            </div>
          </div>

          <div className="panel">
            <div className="muted">Recurring sessions</div>
            <div style={{ fontSize: 29, fontWeight: 700, marginTop: 8 }}>
              {weeklyCount}
            </div>
          </div>

          <div className="panel">
            <div className="muted">One-time sessions</div>
            <div style={{ fontSize: 29, fontWeight: 700, marginTop: 8 }}>
              {oneTimeCount}
            </div>
          </div>
        </div>

        <div className="panel" style={{ marginBottom: 18 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: 19 }}>
                Your teaching schedule
              </h2>
              <p className="muted" style={{ fontSize: 13 }}>
                Your recurring and one-time commitments.
              </p>
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <button
                className={view === "week" ? "primary" : "secondary"}
                onClick={() => setView("week")}
              >
                Weekly
              </button>

              <button
                className={view === "list" ? "primary" : "secondary"}
                onClick={() => setView("list")}
              >
                List
              </button>
            </div>
          </div>

          <input
            placeholder="Search student or subject..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ maxWidth: 350, marginTop: 14 }}
          />

          {view === "week" ? (
            <div
              className="weekgrid"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(7,minmax(0,1fr))",
                gap: 9,
                marginTop: 20,
              }}
            >
              {DAYS.map((day) => (
                <div
                  className={`day ${
                    day === todayName ? "today-column" : "normal-column"
                  }`}
                  key={day}
                  style={{ borderRadius: 12, padding: 9 }}
                >
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      marginBottom: 9,
                    }}
                  >
                    {day.slice(0, 3)}
                    {day === todayName ? " · Today" : ""}
                  </div>

                  {sessionsForDay(day).length === 0 ? (
                    <div
                      className="muted"
                      style={{ fontSize: 11, padding: "8px 0" }}
                    >
                      No tuition
                    </div>
                  ) : (
                    sessionsForDay(day).map((s) => (
                      <div className="session" key={s.id}>
                        <div style={{ fontSize: 12, fontWeight: 700 }}>
                          {s.student}
                        </div>

                        <div
                          className="session-subject"
                          style={{ fontSize: 11, marginTop: 4 }}
                        >
                          {s.subject}
                        </div>

                        <div
                          className="session-time"
                          style={{ fontSize: 10, marginTop: 7 }}
                        >
                          {formatTime(s.start)}
                        </div>

                        <div
                          style={{
                            display: "flex",
                            gap: 5,
                            marginTop: 8,
                          }}
                        >
                          <button
                            className="secondary"
                            style={{ padding: "5px 7px", fontSize: 10 }}
                            onClick={() => openEdit(s)}
                          >
                            Edit
                          </button>

                          <button
                            className="secondary"
                            style={{ padding: "5px 7px", fontSize: 10 }}
                            onClick={() => deleteSession(s.id)}
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div style={{ marginTop: 16 }}>
              {filtered.length === 0 && (
                <p className="muted">No tuition sessions found.</p>
              )}

              {filtered.map((s) => (
                <div className="list-item" key={s.id}>
                  <div>
                    <strong>{s.student}</strong>

                    <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>
                      {s.subject} ·{" "}
                      {s.type === "weekly" ? s.days.join(", ") : s.date}
                    </div>

                    <div className="list-time">
                      {formatTime(s.start)} – {formatTime(s.end)}
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      className="secondary"
                      onClick={() => openEdit(s)}
                    >
                      Edit
                    </button>

                    <button
                      className="secondary"
                      onClick={() => deleteSession(s.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="panel">
          <h3 style={{ marginTop: 0 }}>Quick overview</h3>

          <p className="muted" style={{ fontSize: 13 }}>
            Today's teaching sessions — {todayName}
          </p>

          {sessionsForDay(todayName).length === 0 ? (
            <p className="muted">No tuition scheduled for today.</p>
          ) : (
            sessionsForDay(todayName).map((s) => (
              <div
                key={s.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 10,
                  padding: "10px 0",
                  borderBottom: "1px solid var(--border)",
                }}
              >
                <div>
                  <strong>{s.student}</strong>
                  <div className="muted" style={{ fontSize: 12 }}>
                    {s.subject}
                  </div>
                </div>

                <span style={{ color: "var(--accent2)", fontSize: 13 }}>
                  {formatTime(s.start)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {showForm && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowForm(false);
          }}
        >
          <div className="modal">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h2 style={{ marginTop: 0 }}>
                {editing ? "Edit tuition" : "Add tuition session"}
              </h2>

              <button
                className="secondary"
                onClick={() => setShowForm(false)}
              >
                ✕
              </button>
            </div>

            <label>
              Student name
              <input
                value={form.student}
                onChange={(e) =>
                  setForm({ ...form, student: e.target.value })
                }
                placeholder="Enter student name"
              />
            </label>

            <label>
              Subject
              <input
                value={form.subject}
                onChange={(e) =>
                  setForm({ ...form, subject: e.target.value })
                }
                placeholder="e.g. Biology, Physics, Mathematics"
              />
            </label>

            <label>
              Session type
              <select
                value={form.type}
                onChange={(e) =>
                  setForm({
                    ...form,
                    type: e.target.value as "weekly" | "once",
                  })
                }
              >
                <option value="weekly">Recurring weekly</option>
                <option value="once">One-time session</option>
              </select>
            </label>

            {form.type === "weekly" ? (
              <label>
                Teaching days
                <div className="days">
                  {DAYS.map((day) => (
                    <button
                      key={day}
                      type="button"
                      className={`daypick ${
                        form.days.includes(day) ? "active" : ""
                      }`}
                      onClick={() =>
                        setForm({
                          ...form,
                          days: form.days.includes(day)
                            ? form.days.filter((d) => d !== day)
                            : [...form.days, day],
                        })
                      }
                    >
                      {day.slice(0, 3)}
                    </button>
                  ))}
                </div>
              </label>
            ) : (
              <label>
                Tuition date
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) =>
                    setForm({ ...form, date: e.target.value })
                  }
                />
              </label>
            )}

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 12,
              }}
            >
              <label>
                Start time
                <input
                  type="time"
                  value={form.start}
                  onChange={(e) =>
                    setForm({ ...form, start: e.target.value })
                  }
                />
              </label>

              <label>
                End time
                <input
                  type="time"
                  value={form.end}
                  onChange={(e) =>
                    setForm({ ...form, end: e.target.value })
                  }
                />
              </label>
            </div>

            <label>
              Location (optional)
              <input
                value={form.location}
                onChange={(e) =>
                  setForm({ ...form, location: e.target.value })
                }
                placeholder="Student's home / Online"
              />
            </label>

            <label>
              Notes (optional)
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) =>
                  setForm({ ...form, notes: e.target.value })
                }
                placeholder="Additional details..."
              />
            </label>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 9,
              }}
            >
              <button
                className="secondary"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>

              <button className="primary" onClick={saveSession}>
                Save session
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
