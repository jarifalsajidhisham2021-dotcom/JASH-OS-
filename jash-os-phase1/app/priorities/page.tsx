
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Check,
  Clock3,
  AlertCircle,
  ListTodo,
  CircleCheck,
  CalendarDays,
  Pencil,
  Trash2,
  X,
  Filter,
  Target,
  RefreshCw,
} from "lucide-react";

type Priority = "High" | "Medium" | "Low";
type FilterType =
  | "All"
  | "Pending"
  | "Completed"
  | "High"
  | "Medium"
  | "Low"
  | "Backlog";

type Task = {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  dueDate: string;
  completed: boolean;
};

const STORAGE_KEY = "jash-daily-priorities-v1";

const FILTERS: FilterType[] = [
  "All",
  "Pending",
  "Completed",
  "High",
  "Medium",
  "Low",
  "Backlog",
];

function getDhakaDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find(p => p.type === "year")?.value;
  const month = parts.find(p => p.type === "month")?.value;
  const day = parts.find(p => p.type === "day")?.value;

  return `${year}-${month}-${day}`;
}

function createId() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function getPriorityColor(priority: Priority) {
  if (priority === "High") return "#D66A76";
  if (priority === "Medium") return "#D6AD68";
  return "#72B9A3";
}

export default function PrioritiesPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority>("High");
  const [dueDate, setDueDate] = useState(getDhakaDate());

  const [filter, setFilter] = useState<FilterType>("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const today = getDhakaDate();

  const theme = {
    bg: "var(--bg)",
    panel: "var(--panel)",
    text: "var(--text)",
    muted: "var(--muted)",
    accent: "var(--accent)",
    accent2: "var(--accent2)",
    border: "var(--border)",
  };

  // Load existing tasks without changing their storage structure.
  useEffect(() => {
    function loadTasks() {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved) {
          const parsed = JSON.parse(saved);

          if (Array.isArray(parsed)) {
            setTasks(parsed);
          }
        } else {
          setTasks([]);
        }
      } catch (error) {
        console.error("Could not load priorities:", error);
      }

      setLoaded(true);
    }

    loadTasks();

    window.addEventListener("storage", loadTasks);
    window.addEventListener("focus", loadTasks);

    return () => {
      window.removeEventListener("storage", loadTasks);
      window.removeEventListener("focus", loadTasks);
    };
  }, []);

  // Save changes using the same key used by the Dashboard.
  useEffect(() => {
    if (!loaded) return;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (error) {
      console.error("Could not save priorities:", error);
    }
  }, [tasks, loaded]);

  const completed = tasks.filter(task => task.completed).length;
  const remaining = tasks.length - completed;

  const overdueTasks = tasks.filter(
    task =>
      !task.completed &&
      task.dueDate &&
      task.dueDate < today
  );

  const progress = tasks.length
    ? Math.round((completed / tasks.length) * 100)
    : 0;

  const highCount = tasks.filter(
    task => task.priority === "High" && !task.completed
  ).length;

  const mediumCount = tasks.filter(
    task => task.priority === "Medium" && !task.completed
  ).length;

  const lowCount = tasks.filter(
    task => task.priority === "Low" && !task.completed
  ).length;

  const visibleTasks = useMemo(() => {
    let result = tasks.filter(task => {
      if (filter === "Completed") return task.completed;
      if (filter === "Pending") return !task.completed;

      if (filter === "High") return task.priority === "High";
      if (filter === "Medium") return task.priority === "Medium";
      if (filter === "Low") return task.priority === "Low";

      if (filter === "Backlog") {
        return (
          !task.completed &&
          Boolean(task.dueDate) &&
          task.dueDate < today
        );
      }

      return true;
    });

    const priorityOrder: Record<Priority, number> = {
      High: 0,
      Medium: 1,
      Low: 2,
    };

    result = [...result].sort((a, b) => {
      if (a.completed !== b.completed) {
        return a.completed ? 1 : -1;
      }

      if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      }

      if (a.dueDate && b.dueDate) {
        return a.dueDate.localeCompare(b.dueDate);
      }

      if (a.dueDate) return -1;
      if (b.dueDate) return 1;

      return 0;
    });

    return result;
  }, [tasks, filter, today]);

  const cardStyle = {
    background: theme.panel,
    border: `1px solid ${theme.border}`,
    borderRadius: "16px",
    padding: "20px",
    color: theme.text,
    minWidth: 0,
  };

  const buttonStyle = {
    background: theme.panel,
    color: theme.text,
    border: `1px solid ${theme.border}`,
    borderRadius: "9px",
    padding: "10px 14px",
    cursor: "pointer",
    fontSize: "13px",
    fontWeight: 600 as const,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "7px",
  };

  const inputStyle = {
    width: "100%",
    boxSizing: "border-box" as const,
    padding: "12px",
    marginTop: "7px",
    borderRadius: "9px",
    border: `1px solid ${theme.border}`,
    background: theme.bg,
    color: theme.text,
    fontSize: "14px",
    outline: "none",
  };

  const labelStyle = {
    display: "block",
    color: theme.muted,
    fontSize: "12px",
    fontWeight: 600 as const,
    marginBottom: "4px",
  };

  function resetForm() {
    setTitle("");
    setDescription("");
    setPriority("High");
    setDueDate(getDhakaDate());
    setEditingId(null);
    setShowForm(false);
  }

  function saveTask() {
    if (!title.trim()) {
      alert("Please enter a task title.");
      return;
    }

    if (editingId) {
      setTasks(previous =>
        previous.map(task =>
          task.id === editingId
            ? {
                ...task,
                title: title.trim(),
                description: description.trim(),
                priority,
                dueDate,
              }
            : task
        )
      );
    } else {
      const newTask: Task = {
        id: createId(),
        title: title.trim(),
        description: description.trim(),
        priority,
        dueDate,
        completed: false,
      };

      setTasks(previous => [...previous, newTask]);
      setFilter("All");
    }

    resetForm();
  }

  function editTask(task: Task) {
    setTitle(task.title);
    setDescription(task.description);
    setPriority(task.priority);
    setDueDate(task.dueDate);
    setEditingId(task.id);
    setShowForm(true);

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function toggleTask(id: string) {
    setTasks(previous =>
      previous.map(task =>
        task.id === id
          ? { ...task, completed: !task.completed }
          : task
      )
    );
  }

  function deleteTask(id: string) {
    if (confirm("Are you sure you want to delete this task?")) {
      setTasks(previous =>
        previous.filter(task => task.id !== id)
      );
    }
  }

  function clearCompleted() {
    if (completed === 0) return;

    if (confirm(`Delete all ${completed} completed tasks?`)) {
      setTasks(previous =>
        previous.filter(task => !task.completed)
      );
    }
  }

  function getFilterCount(item: FilterType) {
    if (item === "All") return tasks.length;
    if (item === "Pending") return remaining;
    if (item === "Completed") return completed;
    if (item === "High") return highCount;
    if (item === "Medium") return mediumCount;
    if (item === "Low") return lowCount;
    if (item === "Backlog") return overdueTasks.length;

    return 0;
  }

  function isOverdue(task: Task) {
    return (
      !task.completed &&
      Boolean(task.dueDate) &&
      task.dueDate < today
    );
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        background: theme.bg,
        color: theme.text,
        padding: "clamp(16px, 3vw, 30px)",
        fontFamily: "Arial, sans-serif",
        boxSizing: "border-box",
        transition: "background 0.25s ease, color 0.25s ease",
      }}
    >
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
        {/* HEADER */}
        <header style={{ marginBottom: "25px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              color: theme.accent2,
              fontSize: "11px",
              letterSpacing: "2px",
              fontWeight: 700,
            }}
          >
            <Target size={15} />
            JASH OS / TASK MANAGEMENT
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
              gap: "15px",
              flexWrap: "wrap",
              marginTop: "10px",
            }}
          >
            <div>
              <h1 style={{ fontSize: "clamp(25px, 4vw, 34px)", margin: "0 0 8px" }}>
                Daily Priorities
              </h1>

              <p style={{ color: theme.muted, fontSize: "14px", margin: 0 }}>
                Focus on what matters today.
              </p>
            </div>

            <div
              style={{
                color: theme.muted,
                fontSize: "12px",
                display: "flex",
                alignItems: "center",
                gap: "7px",
              }}
            >
              <CalendarDays size={15} />
              {new Intl.DateTimeFormat("en", {
                weekday: "long",
                month: "short",
                day: "numeric",
                timeZone: "Asia/Dhaka",
              }).format(new Date())}
            </div>
          </div>
        </header>

        {/* SUMMARY CARDS */}
        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
            gap: "12px",
            marginBottom: "16px",
          }}
        >
          {[
            {
              label: "Total tasks",
              value: tasks.length,
              icon: ListTodo,
              color: theme.accent2,
            },
            {
              label: "Completed",
              value: completed,
              icon: CircleCheck,
              color: "#72B9A3",
            },
            {
              label: "Remaining",
              value: remaining,
              icon: Clock3,
              color: "#D6AD68",
            },
            {
              label: "Overdue",
              value: overdueTasks.length,
              icon: AlertCircle,
              color: "#D66A76",
            },
          ].map(item => {
            const Icon = item.icon;

            return (
              <div key={item.label} style={cardStyle}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span style={{ color: theme.muted, fontSize: "12px" }}>
                    {item.label}
                  </span>
                  <Icon size={18} color={item.color} />
                </div>

                <div
                  style={{
                    fontSize: "29px",
                    fontWeight: 700,
                    marginTop: "12px",
                    color: item.color,
                  }}
                >
                  {item.value}
                </div>
              </div>
            );
          })}
        </section>

        {/* PROGRESS */}
        <section style={{ ...cardStyle, marginBottom: "16px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <div>
              <strong style={{ fontSize: "14px" }}>Overall progress</strong>
              <p style={{ color: theme.muted, fontSize: "12px", margin: "5px 0 0" }}>
                Your completed tasks across all priorities
              </p>
            </div>

            <strong style={{ fontSize: "20px", color: theme.accent2 }}>
              {progress}%
            </strong>
          </div>

          <div
            style={{
              height: "9px",
              background: theme.bg,
              borderRadius: "20px",
              overflow: "hidden",
              marginTop: "15px",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${progress}%`,
                background: theme.accent,
                borderRadius: "20px",
                transition: "width 0.3s ease",
              }}
            />
          </div>

          <p style={{ color: theme.muted, fontSize: "11px", marginBottom: 0 }}>
            {completed} of {tasks.length} tasks completed
          </p>
        </section>

        {/* TASK MANAGEMENT */}
        <section style={{ ...cardStyle, marginBottom: "16px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
              flexWrap: "wrap",
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: "18px" }}>My Tasks</h2>
              <p style={{ color: theme.muted, fontSize: "12px", margin: "6px 0 0" }}>
                Create and organize your daily work.
              </p>
            </div>

            <button
              onClick={() => {
                resetForm();
                setShowForm(true);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              style={{
                ...buttonStyle,
                background: theme.accent,
                borderColor: theme.accent,
                color: "#FFFFFF",
              }}
            >
              <Plus size={16} />
              Add Task
            </button>
          </div>

          {/* FORM */}
          {showForm && (
            <div
              style={{
                marginTop: "20px",
                padding: "18px",
                border: `1px solid ${theme.accent2}`,
                borderRadius: "13px",
                background: theme.bg,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "18px",
                }}
              >
                <h3 style={{ margin: 0, fontSize: "16px" }}>
                  {editingId ? "Edit Task" : "Create New Task"}
                </h3>

                <button
                  onClick={resetForm}
                  aria-label="Close form"
                  style={{
                    ...buttonStyle,
                    padding: "7px",
                  }}
                >
                  <X size={16} />
                </button>
              </div>

              <div style={{ marginBottom: "13px" }}>
                <label style={labelStyle}>Task title *</label>
                <input
                  style={inputStyle}
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. Complete pathology revision"
                  autoFocus
                />
              </div>

              <div style={{ marginBottom: "13px" }}>
                <label style={labelStyle}>Description</label>
                <textarea
                  style={{
                    ...inputStyle,
                    minHeight: "85px",
                    resize: "vertical",
                  }}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Additional details..."
                />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: "13px",
                }}
              >
                <div>
                  <label style={labelStyle}>Priority</label>
                  <select
                    style={inputStyle}
                    value={priority}
                    onChange={e => setPriority(e.target.value as Priority)}
                  >
                    <option value="High">High priority</option>
                    <option value="Medium">Medium priority</option>
                    <option value="Low">Low priority</option>
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>Deadline</label>
                  <input
                    type="date"
                    style={inputStyle}
                    value={dueDate}
                    onChange={e => setDueDate(e.target.value)}
                  />
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  gap: "10px",
                  marginTop: "18px",
                  flexWrap: "wrap",
                }}
              >
                <button
                  onClick={saveTask}
                  style={{
                    ...buttonStyle,
                    background: theme.accent,
                    borderColor: theme.accent,
                    color: "#FFFFFF",
                    flex: 1,
                  }}
                >
                  <Check size={15} />
                  {editingId ? "Update Task" : "Save Task"}
                </button>

                <button
                  onClick={resetForm}
                  style={{ ...buttonStyle, flex: 1 }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>

        {/* FILTERS */}
        <section style={{ ...cardStyle, marginBottom: "16px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "14px",
              color: theme.muted,
              fontSize: "12px",
              fontWeight: 700,
            }}
          >
            <Filter size={15} />
            FILTER TASKS
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "8px",
            }}
          >
            {FILTERS.map(item => {
              const selected = filter === item;

              return (
                <button
                  key={item}
                  onClick={() => setFilter(item)}
                  style={{
                    ...buttonStyle,
                    background: selected ? theme.accent : theme.bg,
                    color: selected ? "#FFFFFF" : theme.text,
                    borderColor: selected ? theme.accent : theme.border,
                    padding: "9px 13px",
                  }}
                >
                  {item}
                  <span
                    style={{
                      opacity: selected ? 0.9 : 0.65,
                      fontSize: "11px",
                    }}
                  >
                    {getFilterCount(item)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* TASK LIST */}
        <section style={cardStyle}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "10px",
              flexWrap: "wrap",
              marginBottom: "18px",
            }}
          >
            <div>
              <h2 style={{ fontSize: "18px", margin: 0 }}>
                {filter === "All" ? "All Tasks" : `${filter} Tasks`}
              </h2>
              <p style={{ color: theme.muted, fontSize: "12px", margin: "5px 0 0" }}>
                {visibleTasks.length} task{visibleTasks.length !== 1 ? "s" : ""} found
              </p>
            </div>

            {completed > 0 && (
              <button
                onClick={clearCompleted}
                style={{
                  ...buttonStyle,
                  color: "#D66A76",
                  fontSize: "11px",
                }}
              >
                <Trash2 size={13} />
                Clear completed
              </button>
            )}
          </div>

          {!loaded ? (
            <p style={{ color: theme.muted, textAlign: "center", padding: "25px" }}>
              Loading your tasks...
            </p>
          ) : visibleTasks.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "40px 15px",
                borderRadius: "12px",
                background: theme.bg,
                border: `1px dashed ${theme.border}`,
              }}
            >
              <div style={{ marginBottom: "12px", color: theme.accent2 }}>
                <ListTodo size={30} style={{ margin: "0 auto" }} />
              </div>

              <strong style={{ fontSize: "14px" }}>
                {filter === "All"
                  ? "Your task list is empty"
                  : `No ${filter.toLowerCase()} tasks`}
              </strong>

              <p style={{ color: theme.muted, fontSize: "12px" }}>
                {filter === "All"
                  ? "Add your first task to get started."
                  : "Try another filter or add a new task."}
              </p>

              <button
                onClick={() => {
                  resetForm();
                  setShowForm(true);
                  setFilter("All");
                }}
                style={{
                  ...buttonStyle,
                  background: theme.accent,
                  color: "#FFFFFF",
                  borderColor: theme.accent,
                }}
              >
                <Plus size={14} />
                Add a task
              </button>
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "11px",
              }}
            >
              {visibleTasks.map(task => (
                <div
                  key={task.id}
                  style={{
                    padding: "15px",
                    borderRadius: "12px",
                    background: theme.bg,
                    border: `1px solid ${theme.border}`,
                    opacity: task.completed ? 0.7 : 1,
                    transition: "opacity 0.2s ease",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      gap: "12px",
                      alignItems: "flex-start",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => toggleTask(task.id)}
                      aria-label={`Mark ${task.title} ${
                        task.completed ? "incomplete" : "complete"
                      }`}
                      style={{
                        width: "19px",
                        height: "19px",
                        marginTop: "2px",
                        flexShrink: 0,
                        accentColor: theme.accent,
                        cursor: "pointer",
                      }}
                    />

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          gap: "10px",
                          flexWrap: "wrap",
                        }}
                      >
                        <strong
                          style={{
                            fontSize: "14px",
                            lineHeight: 1.5,
                            textDecoration: task.completed
                              ? "line-through"
                              : "none",
                            overflowWrap: "anywhere",
                          }}
                        >
                          {task.title}
                        </strong>

                        <span
                          style={{
                            fontSize: "10px",
                            fontWeight: 700,
                            color: getPriorityColor(task.priority),
                            background: `${getPriorityColor(task.priority)}18`,
                            border: `1px solid ${getPriorityColor(task.priority)}55`,
                            borderRadius: "20px",
                            padding: "5px 9px",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {task.priority} priority
                        </span>
                      </div>

                      {task.description && (
                        <p
                          style={{
                            color: theme.muted,
                            fontSize: "12px",
                            lineHeight: 1.6,
                            margin: "7px 0",
                            overflowWrap: "anywhere",
                          }}
                        >
                          {task.description}
                        </p>
                      )}

                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "12px",
                          marginTop: "9px",
                          fontSize: "11px",
                          color: theme.muted,
                        }}
                      >
                        <span style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                          <CalendarDays size={12} />
                          {task.dueDate || "No deadline"}
                        </span>

                        {isOverdue(task) && (
                          <span
                            style={{
                              color: "#D66A76",
                              display: "flex",
                              alignItems: "center",
                              gap: "4px",
                              fontWeight: 700,
                            }}
                          >
                            <AlertCircle size={12} />
                            Overdue
                          </span>
                        )}

                        {task.completed && (
                          <span
                            style={{
                              color: "#72B9A3",
                              display: "flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <Check size={12} />
                            Completed
                          </span>
                        )}
                      </div>

                      <div
                        style={{
                          display: "flex",
                          gap: "15px",
                          marginTop: "13px",
                        }}
                      >
                        <button
                          onClick={() => editTask(task)}
                          style={{
                            border: "none",
                            background: "transparent",
                            color: theme.accent2,
                            cursor: "pointer",
                            padding: 0,
                            display: "flex",
                            alignItems: "center",
                            gap: "5px",
                            fontSize: "12px",
                          }}
                        >
                          <Pencil size={13} />
                          Edit
                        </button>

                        <button
                          onClick={() => deleteTask(task.id)}
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "#D66A76",
                            cursor: "pointer",
                            padding: 0,
                            display: "flex",
                            alignItems: "center",
                            gap: "5px",
                            fontSize: "12px",
                          }}
                        >
                          <Trash2 size={13} />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* FOOTER */}
        <footer
          style={{
            textAlign: "center",
            color: theme.muted,
            fontSize: "11px",
            marginTop: "25px",
            paddingBottom: "15px",
          }}
        >
          JASH OS · Daily Priorities · <RefreshCw size={10} style={{ display: "inline", verticalAlign: "middle" }} /> Dashboard synchronized
        </footer>
      </div>
    </main>
  );
}
