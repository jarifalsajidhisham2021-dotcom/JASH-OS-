
"use client";

import { useEffect, useMemo, useState } from "react";

type Exercise = {
  id: string;
  name: string;
  emoji: string;
  muscle: string;
  description: string;
  sets: number;
  reps: string;
  animation: string;
};

type Workout = {
  id: string;
  date: string;
  exercise: string;
  sets: number;
  reps: string;
  weight: string;
};

type Measurement = {
  id: string;
  date: string;
  weight: string;
  waist: string;
  chest: string;
  arm: string;
};

const KEY = "jash-health-fitness-v1";

const exercises: Exercise[] = [
  {
    id: "squat",
    name: "Bodyweight Squat",
    emoji: "🏋️",
    muscle: "Quadriceps · Glutes",
    description:
      "Lower your hips while keeping your chest lifted. Push through your feet to stand.",
    sets: 3,
    reps: "12 reps",
    animation: "squat",
  },
  {
    id: "pushup",
    name: "Push-up",
    emoji: "💪",
    muscle: "Chest · Triceps",
    description:
      "Keep your body straight. Lower your chest towards the floor, then push back up.",
    sets: 3,
    reps: "10 reps",
    animation: "pushup",
  },
  {
    id: "plank",
    name: "Plank",
    emoji: "🧘",
    muscle: "Core · Abdominals",
    description:
      "Keep your body in a straight line and brace your abdominal muscles.",
    sets: 3,
    reps: "30 seconds",
    animation: "plank",
  },
  {
    id: "jumping",
    name: "Jumping Jacks",
    emoji: "🤸",
    muscle: "Full body · Cardio",
    description:
      "Jump while moving your arms overhead and legs apart. Return to the starting position.",
    sets: 3,
    reps: "30 reps",
    animation: "jumping",
  },
  {
    id: "lunge",
    name: "Forward Lunges",
    emoji: "🏃",
    muscle: "Quadriceps · Glutes",
    description:
      "Step forward, bend both knees comfortably, then push back to the starting position.",
    sets: 3,
    reps: "10 each leg",
    animation: "lunge",
  },
  {
    id: "crunch",
    name: "Abdominal Crunch",
    emoji: "🔥",
    muscle: "Abdominals",
    description:
      "Lift your shoulders gently using your abdominal muscles. Avoid pulling your neck.",
    sets: 3,
    reps: "15 reps",
    animation: "crunch",
  },
];

const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};

export default function HealthPage() {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [goal, setGoal] = useState("Build strength and improve fitness");
  const [weeklyTarget, setWeeklyTarget] = useState(4);
  const [selected, setSelected] = useState<Exercise>(exercises[0]);
  const [sets, setSets] = useState("3");
  const [reps, setReps] = useState("12");
  const [weight, setWeight] = useState("");
  const [bodyWeight, setBodyWeight] = useState("");
  const [waist, setWaist] = useState("");
  const [chest, setChest] = useState("");
  const [arm, setArm] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState("workout");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);

      if (saved) {
        const data = JSON.parse(saved);
        setWorkouts(data.workouts || []);
        setMeasurements(data.measurements || []);
        setGoal(data.goal || "Build strength and improve fitness");
        setWeeklyTarget(data.weeklyTarget || 4);
      }
    } catch {
      console.error("Could not load fitness data.");
    }

    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) {
      localStorage.setItem(
        KEY,
        JSON.stringify({ workouts, measurements, goal, weeklyTarget })
      );
    }
  }, [workouts, measurements, goal, weeklyTarget, loaded]);

  const weekWorkouts = useMemo(() => {
    const start = new Date();
    start.setDate(start.getDate() - 6);

    const startDate = new Date(
      start.getTime() - start.getTimezoneOffset() * 60000
    )
      .toISOString()
      .slice(0, 10);

    return workouts.filter(
      (w) => w.date >= startDate && w.date <= today()
    );
  }, [workouts]);

  const latest = measurements[measurements.length - 1];

  function addWorkout() {
    if (!sets || !reps || Number(sets) < 1) return;

    setWorkouts((current) => [
      {
        id: `${Date.now()}`,
        date: today(),
        exercise: selected.name,
        sets: Number(sets),
        reps,
        weight,
      },
      ...current,
    ]);

    setWeight("");
  }

  function addMeasurement() {
    if (!bodyWeight && !waist && !chest && !arm) return;

    setMeasurements((current) => [
      ...current,
      {
        id: `${Date.now()}`,
        date: today(),
        weight: bodyWeight,
        waist,
        chest,
        arm,
      },
    ]);

    setBodyWeight("");
    setWaist("");
    setChest("");
    setArm("");
  }

  if (!loaded) {
    return <main className="health-page">Loading Health & Fitness...</main>;
  }

  return (
    <main className="health-page">
      <style jsx global>{`
        .health-page,
        .health-page * {
          box-sizing: border-box;
        }

        .health-page {
          min-height: 100vh;
          padding: 32px;
          color: var(--text);
          background: var(--bg);
          font-family: Arial, sans-serif;
          transition: background 0.25s ease, color 0.25s ease;
        }

        .health-wrap {
          max-width: 1150px;
          margin: auto;
        }

        .health-eyebrow {
          color: var(--accent2);
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2.5px;
        }

        .health-title {
          font-size: clamp(28px, 4vw, 38px);
          margin: 10px 0;
          letter-spacing: -1.3px;
          color: var(--text);
        }

        .health-subtitle {
          color: var(--muted);
          line-height: 1.6;
        }

        .health-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 14px;
          margin: 26px 0;
        }

        .health-stat {
          padding: 20px;
          background: var(--panel);
          border: 1px solid var(--border);
          border-radius: 16px;
          transition: border-color 0.2s ease;
        }

        .health-stat strong {
          display: block;
          font-size: 28px;
          margin-bottom: 6px;
          color: var(--text);
        }

        .health-stat span {
          color: var(--muted);
          font-size: 12px;
        }

        .health-panel {
          padding: 22px;
          background: var(--panel);
          border: 1px solid var(--border);
          border-radius: 17px;
          margin-bottom: 20px;
        }

        .health-panel h2 {
          margin: 0 0 15px;
          font-size: 17px;
          color: var(--text);
        }

        .health-tabs {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          margin: 25px 0 18px;
        }

        .health-tab {
          padding: 11px 17px;
          border: 1px solid var(--border);
          border-radius: 10px;
          background: var(--panel);
          color: var(--muted);
          cursor: pointer;
          font-size: 12px;
          transition: all 0.2s ease;
        }

        .health-tab:hover {
          border-color: var(--accent2);
          color: var(--text);
        }

        .health-tab.active {
          color: white;
          background: var(--accent);
          border-color: var(--accent2);
        }

        .health-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 15px;
        }

        .exercise-card {
          overflow: hidden;
          border: 1px solid var(--border);
          background: var(--panel);
          border-radius: 16px;
          transition:
            transform 0.2s ease,
            border-color 0.2s ease;
        }

        .exercise-card:hover {
          transform: translateY(-3px);
          border-color: var(--accent2);
        }

        .exercise-art {
          height: 150px;
          display: flex;
          justify-content: center;
          align-items: center;
          background: linear-gradient(
            135deg,
            var(--panel),
            color-mix(in srgb, var(--bg) 65%, var(--panel))
          );
          overflow: hidden;
          border-bottom: 1px solid var(--border);
        }

        .exercise-emoji {
          font-size: 66px;
          display: inline-block;
          filter: drop-shadow(0 8px 12px rgba(0, 0, 0, 0.25));
          animation-duration: 1.8s;
          animation-iteration-count: infinite;
          animation-timing-function: ease-in-out;
        }

        .motion-squat {
          animation-name: squatMotion;
        }

        .motion-pushup {
          animation-name: pushMotion;
        }

        .motion-plank {
          animation-name: plankMotion;
        }

        .motion-jumping {
          animation-name: jumpMotion;
        }

        .motion-lunge {
          animation-name: lungeMotion;
        }

        .motion-crunch {
          animation-name: crunchMotion;
        }

        @keyframes squatMotion {
          0%, 100% {
            transform: translateY(0) scale(1);
          }
          50% {
            transform: translateY(13px) scale(0.92);
          }
        }

        @keyframes pushMotion {
          0%, 100% {
            transform: rotate(0deg) translateY(0);
          }
          50% {
            transform: rotate(12deg) translateY(8px);
          }
        }

        @keyframes plankMotion {
          0%, 100% {
            transform: scale(1) rotate(-2deg);
          }
          50% {
            transform: scale(1.05) rotate(2deg);
          }
        }

        @keyframes jumpMotion {
          0%, 100% {
            transform: translateY(5px) scale(1);
          }
          50% {
            transform: translateY(-20px) scale(1.08);
          }
        }

        @keyframes lungeMotion {
          0%, 100% {
            transform: translateX(-5px) rotate(-5deg);
          }
          50% {
            transform: translateX(8px) rotate(8deg);
          }
        }

        @keyframes crunchMotion {
          0%, 100% {
            transform: rotate(-8deg) translateY(0);
          }
          50% {
            transform: rotate(12deg) translateY(-8px);
          }
        }

        .exercise-content {
          padding: 16px;
        }

        .exercise-content h3 {
          font-size: 15px;
          margin: 0 0 7px;
          color: var(--text);
        }

        .exercise-muscle {
          color: var(--accent2);
          font-size: 11px;
          margin-bottom: 9px;
        }

        .exercise-desc {
          color: var(--muted);
          font-size: 12px;
          line-height: 1.55;
          min-height: 57px;
        }

        .health-button {
          border: 0;
          padding: 11px 15px;
          border-radius: 9px;
          background: var(--accent);
          color: white;
          font-weight: 700;
          cursor: pointer;
          font-size: 12px;
          transition:
            background 0.2s ease,
            transform 0.2s ease;
        }

        .health-button:hover {
          background: var(--accent2);
          transform: translateY(-1px);
        }

        .health-button.secondary {
          background: var(--panel);
          border: 1px solid var(--border);
          color: var(--text);
        }

        .health-button.danger {
          background: transparent;
          color: var(--accent2);
          border: 1px solid transparent;
        }

        .health-button.danger:hover {
          border-color: var(--border);
          background: var(--panel);
        }

        .health-form {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
          margin-top: 14px;
        }

        .health-field label {
          display: block;
          color: var(--muted);
          font-size: 11px;
          margin-bottom: 7px;
        }

        .health-input {
          width: 100%;
          padding: 12px;
          border-radius: 9px;
          border: 1px solid var(--border);
          background: var(--bg);
          color: var(--text);
          outline: none;
          font-size: 13px;
          transition: border-color 0.2s ease;
        }

        .health-input:focus {
          border-color: var(--accent2);
        }

        .health-input option {
          background: var(--panel);
          color: var(--text);
        }

        .health-log {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          padding: 13px 0;
          border-bottom: 1px solid var(--border);
        }

        .health-log:last-child {
          border: 0;
        }

        .health-muted {
          color: var(--muted);
          font-size: 12px;
        }

        .health-goal {
          display: grid;
          grid-template-columns: 1fr 130px;
          gap: 12px;
          align-items: end;
        }

        .health-progress {
          height: 8px;
          border-radius: 20px;
          background: var(--bg);
          overflow: hidden;
          margin-top: 13px;
          border: 1px solid var(--border);
        }

        .health-progress div {
          height: 100%;
          background: var(--accent2);
          border-radius: inherit;
          transition: width 0.3s ease;
        }

        .health-measurements {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 10px;
          margin-top: 15px;
        }

        .health-measure {
          padding: 14px;
          background: var(--bg);
          border-radius: 12px;
          border: 1px solid var(--border);
        }

        .health-measure strong {
          display: block;
          font-size: 19px;
          margin-bottom: 5px;
          color: var(--text);
        }

        .health-measure span {
          font-size: 11px;
          color: var(--muted);
        }

        @media (max-width: 850px) {
          .health-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 600px) {
          .health-page {
            padding: 20px 14px;
          }

          .health-stats {
            grid-template-columns: 1fr;
          }

          .health-grid {
            grid-template-columns: 1fr;
          }

          .health-form {
            grid-template-columns: 1fr 1fr;
          }

          .health-measurements {
            grid-template-columns: 1fr 1fr;
          }

          .health-goal {
            grid-template-columns: 1fr;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .health-page *,
          .health-page *::before,
          .health-page *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      <div className="health-wrap">
        <div className="health-eyebrow">
          JASH OS · PERSONAL WELLNESS
        </div>

        <h1 className="health-title">Health & Fitness</h1>

        <p className="health-subtitle">
          Build strength, track your workouts, and monitor your progress.
        </p>

        <section className="health-stats">
          <div className="health-stat">
            <strong>{weekWorkouts.length}</strong>
            <span>Workout sessions · Last 7 days</span>
          </div>

          <div className="health-stat">
            <strong>{workouts.length}</strong>
            <span>Total exercise logs</span>
          </div>

          <div className="health-stat">
            <strong>{latest?.weight || "—"}</strong>
            <span>
              Latest weight {latest?.weight ? "(kg)" : "not recorded"}
            </span>
          </div>
        </section>

        <section className="health-panel">
          <h2>My fitness goal</h2>

          <div className="health-goal">
            <div className="health-field">
              <label>Current goal</label>
              <input
                className="health-input"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="Enter your fitness goal"
              />
            </div>

            <div className="health-field">
              <label>Weekly workout target</label>
              <input
                className="health-input"
                type="number"
                min="1"
                max="14"
                value={weeklyTarget}
                onChange={(e) =>
                  setWeeklyTarget(
                    Math.min(14, Math.max(1, Number(e.target.value) || 1))
                  )
                }
              />
            </div>
          </div>

          <div className="health-progress">
            <div
              style={{
                width: `${Math.min(
                  100,
                  (weekWorkouts.length / weeklyTarget) * 100
                )}%`,
              }}
            />
          </div>

          <p className="health-muted">
            {weekWorkouts.length} of {weeklyTarget} workout sessions completed
            this week.
          </p>
        </section>

        <div className="health-tabs">
          <button
            className={`health-tab ${tab === "workout" ? "active" : ""}`}
            onClick={() => setTab("workout")}
          >
            Exercise Library
          </button>

          <button
            className={`health-tab ${tab === "log" ? "active" : ""}`}
            onClick={() => setTab("log")}
          >
            Workout Log
          </button>

          <button
            className={`health-tab ${tab === "body" ? "active" : ""}`}
            onClick={() => setTab("body")}
          >
            Body Measurements
          </button>
        </div>

        {tab === "workout" && (
          <>
            <div className="health-grid">
              {exercises.map((exercise) => (
                <article className="exercise-card" key={exercise.id}>
                  <div className="exercise-art">
                    <span
                      className={`exercise-emoji motion-${exercise.animation}`}
                    >
                      {exercise.emoji}
                    </span>
                  </div>

                  <div className="exercise-content">
                    <h3>{exercise.name}</h3>

                    <div className="exercise-muscle">
                      {exercise.muscle}
                    </div>

                    <p className="exercise-desc">
                      {exercise.description}
                    </p>

                    <p className="health-muted">
                      Suggested: {exercise.sets} sets · {exercise.reps}
                    </p>

                    <button
                      className="health-button"
                      onClick={() => {
                        setSelected(exercise);
                        setSets(String(exercise.sets));
                        setReps(exercise.reps.replace(" reps", ""));
                        setTab("log");
                      }}
                    >
                      Select exercise →
                    </button>
                  </div>
                </article>
              ))}
            </div>

            <p className="health-muted" style={{ marginTop: 15 }}>
              These are animated visual cues, not medical-grade demonstrations
              of exercise technique. Use controlled movements and stop if you
              feel pain.
            </p>
          </>
        )}

        {tab === "log" && (
          <>
            <section className="health-panel">
              <h2>＋ Record a workout</h2>

              <div className="health-field">
                <label>Select exercise</label>

                <select
                  className="health-input"
                  value={selected.id}
                  onChange={(e) => {
                    const item = exercises.find(
                      (x) => x.id === e.target.value
                    );

                    if (item) {
                      setSelected(item);
                      setSets(String(item.sets));
                      setReps(item.reps.replace(" reps", ""));
                    }
                  }}
                >
                  {exercises.map((exercise) => (
                    <option key={exercise.id} value={exercise.id}>
                      {exercise.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="health-form">
                <div className="health-field">
                  <label>Sets</label>
                  <input
                    className="health-input"
                    type="number"
                    min="1"
                    value={sets}
                    onChange={(e) => setSets(e.target.value)}
                  />
                </div>

                <div className="health-field">
                  <label>Reps / Duration</label>
                  <input
                    className="health-input"
                    value={reps}
                    onChange={(e) => setReps(e.target.value)}
                  />
                </div>

                <div className="health-field">
                  <label>Weight (kg, optional)</label>
                  <input
                    className="health-input"
                    type="number"
                    min="0"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    placeholder="e.g. 10"
                  />
                </div>
              </div>

              <button
                className="health-button"
                style={{ marginTop: 16 }}
                onClick={addWorkout}
              >
                Save workout
              </button>
            </section>

            <section className="health-panel">
              <h2>Recent workouts</h2>

              {workouts.length === 0 ? (
                <p className="health-muted">
                  Your workout history will appear here.
                </p>
              ) : (
                workouts.map((workout) => (
                  <div className="health-log" key={workout.id}>
                    <div>
                      <strong style={{ fontSize: 13 }}>
                        {workout.exercise}
                      </strong>

                      <div className="health-muted">
                        {workout.date} · {workout.sets} sets · {workout.reps}
                        {workout.weight ? ` · ${workout.weight} kg` : ""}
                      </div>
                    </div>

                    <button
                      className="health-button danger"
                      onClick={() =>
                        setWorkouts((current) =>
                          current.filter((item) => item.id !== workout.id)
                        )
                      }
                    >
                      Delete
                    </button>
                  </div>
                ))
              )}
            </section>
          </>
        )}

        {tab === "body" && (
          <>
            <section className="health-panel">
              <h2>＋ Record body measurements</h2>

              <p className="health-muted">
                Record measurements periodically to observe changes over time.
              </p>

              <div className="health-form">
                <div className="health-field">
                  <label>Weight (kg)</label>
                  <input
                    className="health-input"
                    type="number"
                    value={bodyWeight}
                    onChange={(e) => setBodyWeight(e.target.value)}
                    placeholder="e.g. 74"
                  />
                </div>

                <div className="health-field">
                  <label>Waist (inches)</label>
                  <input
                    className="health-input"
                    type="number"
                    value={waist}
                    onChange={(e) => setWaist(e.target.value)}
                    placeholder="e.g. 35"
                  />
                </div>

                <div className="health-field">
                  <label>Chest (inches)</label>
                  <input
                    className="health-input"
                    type="number"
                    value={chest}
                    onChange={(e) => setChest(e.target.value)}
                    placeholder="Optional"
                  />
                </div>

                <div className="health-field">
                  <label>Arm (inches)</label>
                  <input
                    className="health-input"
                    type="number"
                    value={arm}
                    onChange={(e) => setArm(e.target.value)}
                    placeholder="Optional"
                  />
                </div>
              </div>

              <button
                className="health-button"
                style={{ marginTop: 16 }}
                onClick={addMeasurement}
              >
                Save measurements
              </button>
            </section>

            {latest && (
              <section className="health-panel">
                <h2>Latest measurements</h2>

                <div className="health-measurements">
                  <div className="health-measure">
                    <strong>{latest.weight || "—"}</strong>
                    <span>Weight · kg</span>
                  </div>

                  <div className="health-measure">
                    <strong>{latest.waist || "—"}</strong>
                    <span>Waist · inches</span>
                  </div>

                  <div className="health-measure">
                    <strong>{latest.chest || "—"}</strong>
                    <span>Chest · inches</span>
                  </div>

                  <div className="health-measure">
                    <strong>{latest.arm || "—"}</strong>
                    <span>Arm · inches</span>
                  </div>
                </div>
              </section>
            )}

            <section className="health-panel">
              <h2>Measurement history</h2>

              {measurements.length === 0 ? (
                <p className="health-muted">
                  No measurements recorded yet.
                </p>
              ) : (
                [...measurements].reverse().map((item) => (
                  <div className="health-log" key={item.id}>
                    <div>
                      <strong style={{ fontSize: 13 }}>
                        {item.date}
                      </strong>

                      <div className="health-muted">
                        Weight: {item.weight || "—"} kg · Waist:{" "}
                        {item.waist || "—"} in · Chest:{" "}
                        {item.chest || "—"} in · Arm: {item.arm || "—"} in
                      </div>
                    </div>

                    <button
                      className="health-button danger"
                      onClick={() =>
                        setMeasurements((current) =>
                          current.filter((x) => x.id !== item.id)
                        )
                      }
                    >
                      Delete
                    </button>
                  </div>
                ))
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
