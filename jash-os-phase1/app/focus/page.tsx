
"use client";

import { useEffect, useRef, useState } from "react";

type Mode = "Focus" | "5 Minute Break" | "1 Minute Break";

type FocusSession = {
  id: string;
  completedAt: string;
  durationSeconds: number;
};

const SESSION_KEY = "jash-focus-sessions-v1";

const DURATIONS: Record<Mode, number> = {
  Focus: 25 * 60,
  "5 Minute Break": 5 * 60,
  "1 Minute Break": 60,
};

const MODE_COLORS: Record<Mode, string> = {
  Focus: "var(--accent)",
  "5 Minute Break": "#42BFA5",
  "1 Minute Break": "#D9A441",
};

const MODES: Mode[] = [
  "Focus",
  "5 Minute Break",
  "1 Minute Break",
];

export default function FocusPage() {
  const [mode, setMode] = useState<Mode>("Focus");
  const [remaining, setRemaining] = useState(DURATIONS.Focus);
  const [running, setRunning] = useState(false);

  const completionRecorded = useRef(false);

  const total = DURATIONS[mode];
  const progress = remaining / total;
  const color = MODE_COLORS[mode];

  const radius = 126;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress);

  // Countdown
  useEffect(() => {
    if (!running) return;

    const interval = window.setInterval(() => {
      setRemaining((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [running]);

  // Record completed focus sessions once.
  useEffect(() => {
    if (remaining !== 0) return;

    setRunning(false);

    if (mode !== "Focus" || completionRecorded.current) return;

    completionRecorded.current = true;

    try {
      const saved = localStorage.getItem(SESSION_KEY);
      const sessions: FocusSession[] = saved ? JSON.parse(saved) : [];

      const newSession: FocusSession = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        completedAt: new Date().toISOString(),
        durationSeconds: DURATIONS.Focus,
      };

      localStorage.setItem(
        SESSION_KEY,
        JSON.stringify([...sessions, newSession])
      );
    } catch (error) {
      console.error("Could not save focus session:", error);
    }
  }, [remaining, mode]);

  function selectMode(nextMode: Mode) {
    setRunning(false);
    completionRecorded.current = false;
    setMode(nextMode);
    setRemaining(DURATIONS[nextMode]);
  }

  function toggleTimer() {
    if (remaining === 0) {
      completionRecorded.current = false;
      setRemaining(total);
      setRunning(true);
      return;
    }

    setRunning((previous) => !previous);
  }

  function resetTimer() {
    setRunning(false);
    completionRecorded.current = false;
    setRemaining(total);
  }

  function formatTime(seconds: number) {
    const minutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainder
    ).padStart(2, "0")}`;
  }

  const isCompleted = remaining === 0;
  const isInitial = remaining === total;

  return (
    <main
      style={{
        minHeight: "100vh",
        width: "100%",
        background: "var(--bg)",
        color: "var(--text)",
        display: "grid",
        placeItems: "center",
        padding: "32px 18px",
        boxSizing: "border-box",
      }}
    >
      <section
        style={{
          width: "100%",
          maxWidth: "520px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
        }}
      >
        <div style={{ marginBottom: "36px" }}>
          <div
            style={{
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "3px",
              color: "var(--accent)",
              marginBottom: "10px",
            }}
          >
            JASH OS
          </div>

          <h1
            style={{
              fontSize: "28px",
              fontWeight: 650,
              letterSpacing: "-0.8px",
              margin: 0,
              color: "var(--text)",
            }}
          >
            Focus Studio
          </h1>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "8px",
            marginBottom: "42px",
            width: "100%",
          }}
        >
          {MODES.map((item) => {
            const selected = mode === item;

            return (
              <button
                key={item}
                onClick={() => selectMode(item)}
                style={{
                  border: selected
                    ? `1px solid ${MODE_COLORS[item]}`
                    : "1px solid var(--border)",
                  background: selected
                    ? MODE_COLORS[item]
                    : "var(--panel)",
                  color: selected ? "#FFFFFF" : "var(--muted)",
                  borderRadius: "30px",
                  padding: "11px 17px",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 180ms ease",
                  whiteSpace: "nowrap",
                }}
              >
                {item}
              </button>
            );
          })}
        </div>

        <div
          style={{
            position: "relative",
            width: "min(310px, 78vw)",
            aspectRatio: "1 / 1",
            flexShrink: 0,
          }}
        >
          <svg
            viewBox="0 0 300 300"
            width="100%"
            height="100%"
            style={{
              position: "absolute",
              inset: 0,
              overflow: "visible",
            }}
          >
            <circle
              cx="150"
              cy="150"
              r={radius}
              fill="none"
              stroke="var(--border)"
              strokeWidth="5"
            />

            <circle
              cx="150"
              cy="150"
              r={radius}
              fill="none"
              stroke={color}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              transform="rotate(-90 150 150)"
              style={{
                transition: "stroke-dashoffset 0.9s linear",
              }}
            />
          </svg>

          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "center",
              padding: "20px",
            }}
          >
            <div
              style={{
                color,
                fontSize: "11px",
                fontWeight: 700,
                letterSpacing: "3px",
                marginBottom: "15px",
              }}
            >
              {mode === "Focus" ? "FOCUS TIME" : "BREAK TIME"}
            </div>

            <div
              style={{
                fontSize: "clamp(48px, 12vw, 62px)",
                lineHeight: 1,
                fontWeight: 300,
                letterSpacing: "-3px",
                fontVariantNumeric: "tabular-nums",
                color: "var(--text)",
                whiteSpace: "nowrap",
              }}
            >
              {formatTime(remaining)}
            </div>

            <div
              style={{
                marginTop: "15px",
                fontSize: "11px",
                color: "var(--muted)",
              }}
            >
              {running
                ? "Stay in the zone"
                : isCompleted
                ? "Session complete"
                : "Ready when you are"}
            </div>
          </div>
        </div>

        <button
          onClick={toggleTimer}
          style={{
            marginTop: "38px",
            width: "174px",
            height: "49px",
            border: "none",
            borderRadius: "30px",
            background: color,
            color: "#FFFFFF",
            fontSize: "13px",
            fontWeight: 700,
            letterSpacing: "1px",
            cursor: "pointer",
            boxShadow: `0 7px 24px color-mix(in srgb, ${color} 25%, transparent)`,
            transition: "transform 150ms ease",
          }}
        >
          {running
            ? "Ⅱ   PAUSE"
            : isCompleted
            ? "↻   RESTART"
            : isInitial
            ? "▶   START"
            : "▶   RESUME"}
        </button>

        <button
          onClick={resetTimer}
          style={{
            marginTop: "17px",
            border: "none",
            background: "transparent",
            color: "var(--muted)",
            fontSize: "12px",
            cursor: "pointer",
            padding: "8px 14px",
          }}
        >
          Reset timer
        </button>
      </section>
    </main>
  );
}
