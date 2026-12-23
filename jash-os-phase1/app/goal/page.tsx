
"use client";

import { useEffect, useMemo, useState } from "react";

type Habit = {
  id: string;
  name: string;
  category: string;
  target: number;
  createdAt: string;
  completions: string[];
};

type Goal = {
  id: string;
  title: string;
  category: string;
  deadline: string;
  target: number;
  current: number;
  completed: boolean;
};

const KEY = "jash-goals-habits-v1";

function dateKey(date: Date) {
  const d = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 10);
}

const today = () => dateKey(new Date());

function lastDays(count: number) {
  return Array.from({ length: count }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (count - 1 - i));
    return dateKey(date);
  });
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function streakCount(completions: string[]) {
  const completed = new Set(completions);
  let count = 0;
  const date = new Date();

  if (!completed.has(today())) {
    date.setDate(date.getDate() - 1);
  }

  while (completed.has(dateKey(date))) {
    count++;
    date.setDate(date.getDate() - 1);
  }

  return count;
}

export default function GoalsPage() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState("habits");

  const [habitName, setHabitName] = useState("");
  const [habitCategory, setHabitCategory] = useState("Study");
  const [habitTarget, setHabitTarget] = useState(7);

  const [goalTitle, setGoalTitle] = useState("");
  const [goalCategory, setGoalCategory] = useState("Academic");
  const [goalDeadline, setGoalDeadline] = useState("");
  const [goalTarget, setGoalTarget] = useState("100");
  const [goalCurrent, setGoalCurrent] = useState("0");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) {
        const data = JSON.parse(saved);
        setHabits(data.habits || []);
        setGoals(data.goals || []);
      }
    } catch {
      console.error("Could not load goals and habits.");
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) {
      localStorage.setItem(KEY, JSON.stringify({ habits, goals }));
    }
  }, [habits, goals, loaded]);

  const days = useMemo(() => lastDays(7), []);

  const todayCompleted = habits.filter((habit) =>
    habit.completions.includes(today())
  ).length;

  const weeklyCompletions = habits.reduce(
    (sum, habit) =>
      sum +
      habit.completions.filter((day) => days.includes(day)).length,
    0
  );

  const overallRate = habits.length
    ? Math.round((todayCompleted / habits.length) * 100)
    : 0;

  function addHabit() {
    if (!habitName.trim()) return;

    setHabits((current) => [
      ...current,
      {
        id: makeId(),
        name: habitName.trim(),
        category: habitCategory,
        target: habitTarget,
        createdAt: today(),
        completions: [],
      },
    ]);

    setHabitName("");
  }

  function toggleHabit(habit: Habit) {
    setHabits((current) =>
      current.map((item) => {
        if (item.id !== habit.id) return item;

        const completed = item.completions.includes(today());

        return {
          ...item,
          completions: completed
            ? item.completions.filter((date) => date !== today())
            : [...item.completions, today()],
        };
      })
    );
  }

  function editHabit(habit: Habit) {
    const name = window.prompt("Edit habit name:", habit.name);
    if (!name?.trim()) return;

    setHabits((current) =>
      current.map((item) =>
        item.id === habit.id ? { ...item, name: name.trim() } : item
      )
    );
  }

  function deleteHabit(id: string) {
    if (!window.confirm("Delete this habit and its history?")) return;
    setHabits((current) => current.filter((item) => item.id !== id));
  }

  function addGoal() {
    const target = Number(goalTarget);
    const current = Number(goalCurrent);

    if (!goalTitle.trim() || target <= 0 || current < 0) return;

    setGoals((items) => [
      ...items,
      {
        id: makeId(),
        title: goalTitle.trim(),
        category: goalCategory,
        deadline: goalDeadline,
        target,
        current: Math.min(current, target),
        completed: current >= target,
      },
    ]);

    setGoalTitle("");
    setGoalDeadline("");
    setGoalTarget("100");
    setGoalCurrent("0");
  }

  function updateGoal(id: string, amount: number) {
    setGoals((current) =>
      current.map((goal) => {
        if (goal.id !== id) return goal;

        const value = Math.max(0, Math.min(goal.target, amount));

        return {
          ...goal,
          current: value,
          completed: value >= goal.target,
        };
      })
    );
  }

  function deleteGoal(id: string) {
    if (!window.confirm("Delete this goal?")) return;
    setGoals((current) => current.filter((goal) => goal.id !== id));
  }

  if (!loaded) return <main className="goal-page">Loading...</main>;

  return (
    <main className="goal-page">
      <style jsx global>{`
        * {
          box-sizing: border-box;
        }

        .goal-page {
          min-height: 100vh;
          padding: 32px;
          background: var(--bg);
          color: var(--text);
          font-family: Arial, sans-serif;
          transition: background 0.2s, color 0.2s;
        }

        .goal-wrap {
          max-width: 1120px;
          margin: auto;
        }

        .goal-eyebrow {
          color: var(--accent2);
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2.5px;
        }

        .goal-title {
          font-size: clamp(28px, 4vw, 38px);
          margin: 10px 0;
          letter-spacing: -1.3px;
        }

        .goal-subtitle {
          color: var(--muted);
          line-height: 1.6;
        }

        .goal-stats {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 13px;
          margin: 27px 0;
        }

        .goal-stat {
          background: var(--panel);
          border: 1px solid var(--border);
          padding: 19px;
          border-radius: 15px;
        }

        .goal-stat strong {
          display: block;
          font-size: 27px;
          margin-bottom: 6px;
          color: var(--text);
        }

        .goal-stat span {
          font-size: 12px;
          color: var(--muted);
        }

        .goal-panel {
          padding: 22px;
          background: var(--panel);
          border: 1px solid var(--border);
          border-radius: 17px;
          margin-bottom: 18px;
        }

        .goal-panel h2 {
          font-size: 17px;
          margin: 0 0 16px;
          color: var(--text);
        }

        .goal-tabs {
          display: flex;
          gap: 9px;
          margin: 25px 0 18px;
          flex-wrap: wrap;
        }

        .goal-tab {
          padding: 11px 17px;
          background: var(--panel);
          color: var(--muted);
          border: 1px solid var(--border);
          border-radius: 10px;
          cursor: pointer;
          font-size: 12px;
          transition: 0.2s;
        }

        .goal-tab.active {
          background: var(--accent);
          color: white;
          border-color: var(--accent);
        }

        .goal-form {
          display: grid;
          grid-template-columns: 1.5fr 1fr 1fr auto;
          gap: 11px;
        }

        .goal-field label {
          display: block;
          color: var(--muted);
          font-size: 11px;
          margin-bottom: 7px;
        }

        .goal-input {
          width: 100%;
          padding: 12px;
          background: var(--bg);
          border: 1px solid var(--border);
          border-radius: 9px;
          color: var(--text);
          font-size: 13px;
          outline: none;
        }

        .goal-input:focus {
          border-color: var(--accent2);
        }

        .goal-input option {
          background: var(--panel);
          color: var(--text);
        }

        .goal-button {
          border: 0;
          border-radius: 9px;
          padding: 11px 15px;
          background: var(--accent);
          color: white;
          font-weight: 700;
          font-size: 12px;
          cursor: pointer;
          transition: 0.2s;
        }

        .goal-button:hover {
          filter: brightness(1.12);
        }

        .goal-button.secondary {
          background: var(--bg);
          color: var(--text);
          border: 1px solid var(--border);
        }

        .goal-button.danger {
          background: transparent;
          color: var(--accent2);
          border: 1px solid transparent;
        }

        .goal-habit {
          padding: 17px;
          border: 1px solid var(--border);
          background: var(--bg);
          border-radius: 13px;
          margin-bottom: 11px;
        }

        .goal-habit-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }

        .goal-habit-name {
          font-size: 14px;
          font-weight: 700;
          color: var(--text);
        }

        .goal-muted {
          color: var(--muted);
          font-size: 12px;
        }

        .goal-week {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 7px;
          margin-top: 14px;
        }

        .goal-day {
          text-align: center;
          padding: 9px 2px;
          border-radius: 9px;
          background: var(--panel);
          border: 1px solid var(--border);
          color: var(--muted);
          font-size: 10px;
        }

        .goal-day.done {
          background: var(--accent);
          color: white;
          border-color: var(--accent);
        }

        .goal-day strong {
          display: block;
          font-size: 13px;
          margin-top: 5px;
        }

        .goal-progress {
          height: 8px;
          background: var(--bg);
          border: 1px solid var(--border);
          border-radius: 20px;
          overflow: hidden;
          margin: 12px 0;
        }

        .goal-progress div {
          height: 100%;
          background: var(--accent2);
          border-radius: 20px;
          transition: width 0.3s;
        }

        .goal-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-top: 14px;
        }

        .goal-empty {
          padding: 30px;
          border: 1px dashed var(--border);
          border-radius: 13px;
          text-align: center;
          color: var(--muted);
        }

        .goal-completed {
          color: var(--accent2);
          font-size: 11px;
          font-weight: 700;
        }

        @media (max-width: 800px) {
          .goal-stats {
            grid-template-columns: repeat(2, 1fr);
          }

          .goal-form {
            grid-template-columns: 1fr 1fr;
          }
        }

        @media (max-width: 550px) {
          .goal-page {
            padding: 20px 14px;
          }

          .goal-form {
            grid-template-columns: 1fr;
          }

          .goal-habit-head {
            align-items: flex-start;
            flex-direction: column;
          }

          .goal-row {
            align-items: flex-start;
          }
        }
      `}</style>

      <div className="goal-wrap">
        <div className="goal-eyebrow">JASH OS · PERSONAL DEVELOPMENT</div>

        <h1 className="goal-title">Goals & Habits</h1>

        <p className="goal-subtitle">
          Small daily actions. Consistent progress. Bigger achievements.
        </p>

        <section className="goal-stats">
          <div className="goal-stat">
            <strong>{habits.length}</strong>
            <span>Active habits</span>
          </div>

          <div className="goal-stat">
            <strong>{todayCompleted}/{habits.length}</strong>
            <span>Completed today</span>
          </div>

          <div className="goal-stat">
            <strong>{weeklyCompletions}</strong>
            <span>Weekly check-ins</span>
          </div>

          <div className="goal-stat">
            <strong>{goals.filter((g) => g.completed).length}</strong>
            <span>Goals achieved</span>
          </div>
        </section>

        <section className="goal-panel">
          <div className="goal-row" style={{ marginTop: 0 }}>
            <h2 style={{ margin: 0 }}>Today's consistency</h2>
            <strong style={{ color: "var(--accent2)" }}>
              {overallRate}%
            </strong>
          </div>

          <div className="goal-progress">
            <div style={{ width: `${overallRate}%` }} />
          </div>

          <p className="goal-muted">
            {todayCompleted} of {habits.length} habits completed today.
          </p>
        </section>

        <div className="goal-tabs">
          <button
            className={`goal-tab ${tab === "habits" ? "active" : ""}`}
            onClick={() => setTab("habits")}
          >
            Daily Habits
          </button>

          <button
            className={`goal-tab ${tab === "goals" ? "active" : ""}`}
            onClick={() => setTab("goals")}
          >
            Long-term Goals
          </button>
        </div>

        {tab === "habits" && (
          <>
            <section className="goal-panel">
              <h2>＋ Create a habit</h2>

              <div className="goal-form">
                <div className="goal-field">
                  <label>Habit name</label>
                  <input
                    className="goal-input"
                    placeholder="e.g. Study for 2 hours"
                    value={habitName}
                    onChange={(e) => setHabitName(e.target.value)}
                  />
                </div>

                <div className="goal-field">
                  <label>Category</label>
                  <select
                    className="goal-input"
                    value={habitCategory}
                    onChange={(e) => setHabitCategory(e.target.value)}
                  >
                    <option>Study</option>
                    <option>Health</option>
                    <option>Fitness</option>
                    <option>Personal</option>
                    <option>Career</option>
                    <option>Other</option>
                  </select>
                </div>

                <div className="goal-field">
                  <label>Weekly target (days)</label>
                  <input
                    className="goal-input"
                    type="number"
                    min="1"
                    max="7"
                    value={habitTarget}
                    onChange={(e) =>
                      setHabitTarget(
                        Math.max(1, Math.min(7, Number(e.target.value)))
                      )
                    }
                  />
                </div>

                <button className="goal-button" onClick={addHabit}>
                  + Add habit
                </button>
              </div>
            </section>

            <section className="goal-panel">
              <h2>Your daily habits</h2>

              {habits.length === 0 ? (
                <div className="goal-empty">
                  No habits yet. Create your first habit above.
                </div>
              ) : (
                habits.map((habit) => {
                  const streak = streakCount(habit.completions);
                  const done = habit.completions.includes(today());

                  return (
                    <article className="goal-habit" key={habit.id}>
                      <div className="goal-habit-head">
                        <div>
                          <div className="goal-habit-name">
                            {habit.name}
                          </div>

                          <div
                            className="goal-muted"
                            style={{ marginTop: 5 }}
                          >
                            {habit.category} · Target {habit.target} days/week
                            · {streak} day streak
                          </div>
                        </div>

                        <div
                          style={{
                            display: "flex",
                            gap: 7,
                            flexWrap: "wrap",
                          }}
                        >
                          <button
                            className={`goal-button ${done ? "secondary" : ""}`}
                            onClick={() => toggleHabit(habit)}
                          >
                            {done ? "✓ Completed" : "Mark complete"}
                          </button>

                          <button
                            className="goal-button secondary"
                            onClick={() => editHabit(habit)}
                          >
                            Edit
                          </button>

                          <button
                            className="goal-button danger"
                            onClick={() => deleteHabit(habit.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>

                      <div className="goal-week">
                        {days.map((day) => {
                          const completed = habit.completions.includes(day);

                          return (
                            <div
                              className={`goal-day ${completed ? "done" : ""}`}
                              key={day}
                            >
                              {new Date(`${day}T00:00:00`).toLocaleDateString(
                                "en-US",
                                { weekday: "short" }
                              )}

                              <strong>{completed ? "✓" : "·"}</strong>
                            </div>
                          );
                        })}
                      </div>
                    </article>
                  );
                })
              )}
            </section>
          </>
        )}

        {tab === "goals" && (
          <>
            <section className="goal-panel">
              <h2>＋ Create a long-term goal</h2>

              <div className="goal-form">
                <div className="goal-field">
                  <label>Goal title</label>
                  <input
                    className="goal-input"
                    placeholder="e.g. Complete Pathology syllabus"
                    value={goalTitle}
                    onChange={(e) => setGoalTitle(e.target.value)}
                  />
                </div>

                <div className="goal-field">
                  <label>Category</label>
                  <select
                    className="goal-input"
                    value={goalCategory}
                    onChange={(e) => setGoalCategory(e.target.value)}
                  >
                    <option>Academic</option>
                    <option>Career</option>
                    <option>Fitness</option>
                    <option>Financial</option>
                    <option>Personal</option>
                    <option>Other</option>
                  </select>
                </div>

                <div className="goal-field">
                  <label>Deadline</label>
                  <input
                    className="goal-input"
                    type="date"
                    value={goalDeadline}
                    onChange={(e) => setGoalDeadline(e.target.value)}
                  />
                </div>

                <div className="goal-field">
                  <label>Target value</label>
                  <input
                    className="goal-input"
                    type="number"
                    min="1"
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(e.target.value)}
                  />
                </div>

                <div className="goal-field">
                  <label>Current progress</label>
                  <input
                    className="goal-input"
                    type="number"
                    min="0"
                    value={goalCurrent}
                    onChange={(e) => setGoalCurrent(e.target.value)}
                  />
                </div>

                <button className="goal-button" onClick={addGoal}>
                  + Create goal
                </button>
              </div>
            </section>

            <section className="goal-panel">
              <h2>My goals</h2>

              {goals.length === 0 ? (
                <div className="goal-empty">
                  No goals added yet. Create your first goal above.
                </div>
              ) : (
                goals.map((goal) => {
                  const percent = Math.round(
                    (goal.current / goal.target) * 100
                  );

                  return (
                    <article className="goal-habit" key={goal.id}>
                      <div className="goal-row" style={{ marginTop: 0 }}>
                        <div>
                          <div className="goal-habit-name">
                            {goal.title}
                          </div>

                          <div
                            className="goal-muted"
                            style={{ marginTop: 5 }}
                          >
                            {goal.category}
                            {goal.deadline
                              ? ` · Deadline: ${goal.deadline}`
                              : ""}
                          </div>
                        </div>

                        {goal.completed && (
                          <span className="goal-completed">
                            ✓ Achieved
                          </span>
                        )}
                      </div>

                      <div className="goal-progress">
                        <div style={{ width: `${percent}%` }} />
                      </div>

                      <div className="goal-row">
                        <span className="goal-muted">
                          {goal.current} / {goal.target} · {percent}%
                        </span>

                        <div style={{ display: "flex", gap: 7 }}>
                          <button
                            className="goal-button secondary"
                            onClick={() => {
                              const value = window.prompt(
                                "Enter updated progress:",
                                String(goal.current)
                              );

                              if (
                                value !== null &&
                                value.trim() !== "" &&
                                Number.isFinite(Number(value))
                              ) {
                                updateGoal(goal.id, Number(value));
                              }
                            }}
                          >
                            Update
                          </button>

                          <button
                            className="goal-button danger"
                            onClick={() => deleteGoal(goal.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
