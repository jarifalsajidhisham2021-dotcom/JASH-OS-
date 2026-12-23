
"use client";

import { useEffect, useMemo, useState } from "react";

type Priority = "High" | "Medium" | "Low";
type RepeatType = "none" | "daily" | "weekly";
type ViewType = "month" | "week" | "day";

type CalendarEvent = {
  id: string;
  title: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  category: string;
  priority: Priority;
  repeat: RepeatType;
  completedDates: string[];
};

const STORAGE_KEY = "jash-calendar-events-v3";

const categories = [
  "College", "Tuition", "Study", "Gym",
  "Personal", "Meal", "Sleep", "Other",
];

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function dateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function occursOn(event: CalendarEvent, date: Date): boolean {
  const eventDate = parseDate(event.date);
  const difference = Math.floor(
    (new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() -
      new Date(
        eventDate.getFullYear(),
        eventDate.getMonth(),
        eventDate.getDate()
      ).getTime()) / 86400000
  );

  if (difference < 0) return false;
  if (event.repeat === "none") return difference === 0;
  if (event.repeat === "daily") return true;
  if (event.repeat === "weekly") return difference % 7 === 0;

  return false;
}

function startOfWeek(date: Date): Date {
  const result = new Date(date);
  result.setDate(result.getDate() - result.getDay());
  result.setHours(0, 0, 0, 0);
  return result;
}

export default function CalendarPage() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [view, setView] = useState<ViewType>("month");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [category, setCategory] = useState("Study");
  const [priority, setPriority] = useState<Priority>("Medium");
  const [repeat, setRepeat] = useState<RepeatType>("none");

  const selectedKey = dateKey(selectedDate);

  // Global theme-aware styles.
  const cardStyle = {
    background: "var(--panel)",
    border: "1px solid var(--border)",
    borderRadius: "16px",
    padding: "18px",
    marginBottom: "18px",
    color: "var(--text)",
  } as const;

  const buttonStyle = {
    padding: "9px 13px",
    borderRadius: "9px",
    border: "1px solid var(--border)",
    background: "var(--panel)",
    color: "var(--text)",
    cursor: "pointer",
    fontSize: "13px",
  } as const;

  const inputStyle = {
    display: "block",
    width: "100%",
    boxSizing: "border-box" as const,
    padding: "11px",
    marginTop: "6px",
    borderRadius: "8px",
    border: "1px solid var(--border)",
    background: "var(--bg)",
    color: "var(--text)",
    fontSize: "14px",
  };

  const mutedStyle = {
    color: "var(--muted)",
    fontSize: "13px",
  } as const;

  const accentButtonStyle = {
    ...buttonStyle,
    background: "var(--accent)",
    borderColor: "var(--accent)",
    color: "#FFFFFF",
  } as const;

  // Load saved events.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setEvents(JSON.parse(saved) as CalendarEvent[]);
      }
    } catch {
      console.error("Could not load calendar events.");
    }

    setLoaded(true);
  }, []);

  // Save events without changing the existing storage key.
  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  }, [events, loaded]);

  const selectedEvents = useMemo(() => {
    return events
      .filter(event => occursOn(event, selectedDate))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [events, selectedDate]);

  const completedCount = selectedEvents.filter(event =>
    event.completedDates.includes(selectedKey)
  ).length;

  const progress = selectedEvents.length === 0
    ? 0
    : Math.round((completedCount / selectedEvents.length) * 100);

  // Generate calendar dates.
  const firstDate = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth(),
    1
  );

  const firstDay = firstDate.getDay();

  const totalDays = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth() + 1,
    0
  ).getDate();

  const monthDays: Date[] = [];

  for (let i = 0; i < firstDay; i++) {
    monthDays.push(
      new Date(
        currentDate.getFullYear(),
        currentDate.getMonth(),
        i - firstDay + 1
      )
    );
  }

  for (let day = 1; day <= totalDays; day++) {
    monthDays.push(
      new Date(currentDate.getFullYear(), currentDate.getMonth(), day)
    );
  }

  while (monthDays.length % 7 !== 0) {
    const last = monthDays[monthDays.length - 1];
    const next = new Date(last);
    next.setDate(next.getDate() + 1);
    monthDays.push(next);
  }

  const weekStart = startOfWeek(selectedDate);

  const weekDates = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(date.getDate() + index);
    return date;
  });

  const monthName = currentDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  function moveDate(direction: number) {
    const next = new Date(currentDate);

    if (view === "month") {
      next.setMonth(next.getMonth() + direction);
    } else if (view === "week") {
      next.setDate(next.getDate() + direction * 7);
    } else {
      next.setDate(next.getDate() + direction);
    }

    setCurrentDate(next);
    setSelectedDate(next);
  }

  function goToday() {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDate(today);
  }

  function resetForm() {
    setTitle("");
    setDescription("");
    setStartTime("09:00");
    setEndTime("10:00");
    setCategory("Study");
    setPriority("Medium");
    setRepeat("none");
    setEditingId(null);
    setShowForm(false);
  }

  function openNewEvent() {
    resetForm();
    setShowForm(true);
  }

  function saveEvent() {
    if (!title.trim()) {
      alert("Please enter an event title.");
      return;
    }

    if (endTime <= startTime) {
      alert("End time must be later than start time.");
      return;
    }

    if (editingId !== null) {
      setEvents(previous =>
        previous.map(event =>
          event.id === editingId
            ? {
                ...event,
                title: title.trim(),
                description,
                date: dateKey(selectedDate),
                startTime,
                endTime,
                category,
                priority,
                repeat,
              }
            : event
        )
      );
    } else {
      const newEvent: CalendarEvent = {
        id: crypto.randomUUID(),
        title: title.trim(),
        description,
        date: dateKey(selectedDate),
        startTime,
        endTime,
        category,
        priority,
        repeat,
        completedDates: [],
      };

      setEvents(previous => [...previous, newEvent]);
    }

    resetForm();
  }

  function editEvent(event: CalendarEvent) {
    setEditingId(event.id);
    setTitle(event.title);
    setDescription(event.description);
    setStartTime(event.startTime);
    setEndTime(event.endTime);
    setCategory(event.category);
    setPriority(event.priority);
    setRepeat(event.repeat);
    setShowForm(true);
  }

  function deleteEvent(id: string) {
    if (confirm("Are you sure you want to delete this event?")) {
      setEvents(previous => previous.filter(event => event.id !== id));
    }
  }

  function toggleComplete(event: CalendarEvent) {
    setEvents(previous =>
      previous.map(item => {
        if (item.id !== event.id) return item;

        const alreadyDone = item.completedDates.includes(selectedKey);

        return {
          ...item,
          completedDates: alreadyDone
            ? item.completedDates.filter(date => date !== selectedKey)
            : [...item.completedDates, selectedKey],
        };
      })
    );
  }

  function eventsOnDate(date: Date): number {
    return events.filter(event => occursOn(event, date)).length;
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "var(--bg)",
        color: "var(--text)",
        padding: "24px",
        boxSizing: "border-box",
        fontFamily: "Arial, sans-serif",
        transition: "background 0.2s ease, color 0.2s ease",
      }}
    >
      {/* PAGE HEADER */}
      <header style={{ marginBottom: "25px" }}>
        <p style={{
          color: "var(--accent2)",
          fontSize: "12px",
          letterSpacing: "2px",
          marginBottom: "8px",
        }}>
          JASH OS / PLANNING
        </p>

        <h1 style={{ fontSize: "28px", margin: "0" }}>
          Calendar & Schedule
        </h1>

        <p style={mutedStyle}>
          Organize your days. Build your routine.
        </p>
      </header>

      {/* CALENDAR CARD */}
      <section style={cardStyle}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
        }}>
          <h2 style={{ margin: "0" }}>{monthName}</h2>

          <div style={{ display: "flex", gap: "7px" }}>
            <button onClick={() => moveDate(-1)} style={buttonStyle}>←</button>
            <button onClick={goToday} style={buttonStyle}>Today</button>
            <button onClick={() => moveDate(1)} style={buttonStyle}>→</button>
          </div>
        </div>

        {/* VIEW SELECTOR */}
        <div style={{
          display: "flex",
          gap: "8px",
          marginTop: "20px",
          flexWrap: "wrap",
        }}>
          {(["month", "week", "day"] as ViewType[]).map(item => (
            <button
              key={item}
              onClick={() => setView(item)}
              style={{
                ...buttonStyle,
                background: view === item ? "var(--accent)" : "var(--panel)",
                borderColor: view === item ? "var(--accent2)" : "var(--border)",
                color: "var(--text)",
                textTransform: "capitalize",
              }}
            >
              {item}
            </button>
          ))}
        </div>

        {/* MONTH VIEW */}
        {view === "month" && (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
            gap: "5px",
            marginTop: "20px",
          }}>
            {weekdays.map(day => (
              <div
                key={day}
                style={{
                  textAlign: "center",
                  color: "var(--accent2)",
                  fontSize: "12px",
                  padding: "8px 0",
                }}
              >
                {day}
              </div>
            ))}

            {monthDays.map((date, index) => {
              const key = dateKey(date);
              const selected = key === selectedKey;
              const isCurrentMonth =
                date.getMonth() === currentDate.getMonth();
              const count = eventsOnDate(date);

              return (
                <button
                  key={`${key}-${index}`}
                  onClick={() => setSelectedDate(new Date(date))}
                  style={{
                    minHeight: "58px",
                    padding: "6px 2px",
                    borderRadius: "9px",
                    border: selected
                      ? "2px solid var(--accent2)"
                      : "1px solid var(--border)",
                    background: selected ? "var(--accent)" : "transparent",
                    color: isCurrentMonth ? "var(--text)" : "var(--muted)",
                    cursor: "pointer",
                    textAlign: "center",
                  }}
                >
                  <span style={{ display: "block", fontSize: "13px" }}>
                    {date.getDate()}
                  </span>

                  {count > 0 && (
                    <span style={{
                      display: "inline-block",
                      marginTop: "5px",
                      width: "6px",
                      height: "6px",
                      borderRadius: "50%",
                      background: "var(--accent2)",
                    }} />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* WEEK VIEW */}
        {view === "week" && (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
            gap: "5px",
            marginTop: "20px",
          }}>
            {weekDates.map(date => {
              const key = dateKey(date);
              const isSelected = key === selectedKey;

              return (
                <button
                  key={key}
                  onClick={() => setSelectedDate(new Date(date))}
                  style={{
                    ...buttonStyle,
                    padding: "10px 2px",
                    background: isSelected ? "var(--accent)" : "transparent",
                    textAlign: "center",
                  }}
                >
                  <span style={{ display: "block", fontSize: "11px" }}>
                    {weekdays[date.getDay()]}
                  </span>

                  <strong>{date.getDate()}</strong>

                  {eventsOnDate(date) > 0 && (
                    <span style={{
                      display: "block",
                      fontSize: "10px",
                      color: "var(--accent2)",
                    }}>
                      {eventsOnDate(date)} events
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* DAY VIEW */}
        {view === "day" && (
          <p style={{ marginTop: "20px" }}>
            {formatDate(selectedDate)}
          </p>
        )}
      </section>

      {/* DAILY SCHEDULE */}
      <section style={cardStyle}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "10px",
        }}>
          <div>
            <h2 style={{ margin: "0" }}>Daily Schedule</h2>
            <p style={mutedStyle}>{formatDate(selectedDate)}</p>
          </div>

          <button onClick={openNewEvent} style={accentButtonStyle}>
            + Add Event
          </button>
        </div>

        {/* DAILY PROGRESS */}
        <div style={{ marginTop: "16px" }}>
          <div style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "13px",
          }}>
            <span>Daily progress</span>
            <strong>{progress}%</strong>
          </div>

          <div style={{
            height: "9px",
            background: "var(--border)",
            borderRadius: "20px",
            marginTop: "8px",
            overflow: "hidden",
          }}>
            <div style={{
              height: "100%",
              width: `${progress}%`,
              background: "var(--accent2)",
              transition: "width 0.2s",
            }} />
          </div>

          <p style={mutedStyle}>
            {completedCount} of {selectedEvents.length} completed
          </p>
        </div>

        {/* EVENT FORM */}
        {showForm && (
          <div style={{
            marginTop: "18px",
            padding: "15px",
            background: "var(--bg)",
            border: "1px solid var(--accent2)",
            borderRadius: "12px",
          }}>
            <h3>
              {editingId !== null ? "Edit Event" : "Create New Event"}
            </h3>

            <label>
              Event title *
              <input
                style={inputStyle}
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Pathology study"
              />
            </label>

            <label style={{ display: "block", marginTop: "12px" }}>
              Description
              <textarea
                style={{ ...inputStyle, minHeight: "65px" }}
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Event details..."
              />
            </label>

            <div style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "10px",
              marginTop: "12px",
            }}>
              <label>
                Start time
                <input
                  type="time"
                  style={inputStyle}
                  value={startTime}
                  onChange={e => setStartTime(e.target.value)}
                />
              </label>

              <label>
                End time
                <input
                  type="time"
                  style={inputStyle}
                  value={endTime}
                  onChange={e => setEndTime(e.target.value)}
                />
              </label>
            </div>

            <label style={{ display: "block", marginTop: "12px" }}>
              Category
              <select
                style={inputStyle}
                value={category}
                onChange={e => setCategory(e.target.value)}
              >
                {categories.map(item => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>

            <label style={{ display: "block", marginTop: "12px" }}>
              Priority
              <select
                style={inputStyle}
                value={priority}
                onChange={e => setPriority(e.target.value as Priority)}
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </label>

            <label style={{ display: "block", marginTop: "12px" }}>
              Repeat
              <select
                style={inputStyle}
                value={repeat}
                onChange={e => setRepeat(e.target.value as RepeatType)}
              >
                <option value="none">Does not repeat</option>
                <option value="daily">Every day</option>
                <option value="weekly">Every week</option>
              </select>
            </label>

            <p style={mutedStyle}>
              Recurring events continue indefinitely from the selected date.
              Editing or deleting one changes its entire series.
            </p>

            <div style={{
              display: "flex",
              gap: "10px",
              marginTop: "15px",
            }}>
              <button
                onClick={saveEvent}
                style={{ ...accentButtonStyle, flex: "1" }}
              >
                Save Event
              </button>

              <button
                onClick={resetForm}
                style={{ ...buttonStyle, flex: "1" }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* EVENT LIST */}
        <h3 style={{ marginTop: "24px" }}>
          Your Events ({selectedEvents.length})
        </h3>

        {selectedEvents.length === 0 ? (
          <p style={{
            color: "var(--muted)",
            textAlign: "center",
            padding: "20px",
          }}>
            No events planned for this day.
          </p>
        ) : (
          <div style={{
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}>
            {selectedEvents.map(event => {
              const done = event.completedDates.includes(selectedKey);

              const priorityColor =
                event.priority === "High"
                  ? "#D66A76"
                  : event.priority === "Medium"
                    ? "#D6AD68"
                    : "#72B9A3";

              return (
                <div
                  key={event.id}
                  style={{
                    padding: "14px",
                    borderRadius: "12px",
                    background: "var(--bg)",
                    border: "1px solid var(--border)",
                    opacity: done ? 0.7 : 1,
                  }}
                >
                  <div style={{
                    display: "flex",
                    gap: "10px",
                    alignItems: "flex-start",
                  }}>
                    <input
                      type="checkbox"
                      checked={done}
                      onChange={() => toggleComplete(event)}
                      style={{
                        width: "19px",
                        height: "19px",
                        marginTop: "3px",
                        accentColor: "var(--accent2)",
                      }}
                    />

                    <div style={{ flex: "1", minWidth: "0" }}>
                      <div style={{
                        display: "flex",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: "8px",
                      }}>
                        <strong style={{
                          textDecoration: done ? "line-through" : "none",
                        }}>
                          {event.title}
                        </strong>

                        <span style={{
                          color: "var(--muted)",
                          fontSize: "12px",
                        }}>
                          {event.startTime} – {event.endTime}
                        </span>
                      </div>

                      {event.description && (
                        <p style={{
                          color: "var(--muted)",
                          fontSize: "13px",
                        }}>
                          {event.description}
                        </p>
                      )}

                      <div style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "7px",
                        marginTop: "9px",
                      }}>
                        <span style={{
                          fontSize: "11px",
                          padding: "4px 8px",
                          borderRadius: "20px",
                          background: "var(--panel)",
                          color: "var(--text)",
                        }}>
                          {event.category}
                        </span>

                        <span style={{
                          fontSize: "11px",
                          padding: "4px 8px",
                          borderRadius: "20px",
                          color: priorityColor,
                        }}>
                          {event.priority} priority
                        </span>

                        {event.repeat !== "none" && (
                          <span style={{
                            fontSize: "11px",
                            color: "var(--accent2)",
                          }}>
                            ↻ {event.repeat}
                          </span>
                        )}
                      </div>

                      <div style={{
                        display: "flex",
                        gap: "18px",
                        marginTop: "12px",
                      }}>
                        <button
                          onClick={() => editEvent(event)}
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "var(--accent2)",
                            cursor: "pointer",
                          }}
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => deleteEvent(event.id)}
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "#D66A76",
                            cursor: "pointer",
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <p style={{
        color: "var(--muted)",
        fontSize: "11px",
        textAlign: "center",
        marginTop: "25px",
      }}>
        JASH OS · Calendar & Planning
      </p>
    </main>
  );
}
