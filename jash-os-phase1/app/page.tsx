
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity, Bell, BookOpen, CalendarDays, Check, CheckCircle2,
  ChevronDown, ChevronRight, Circle, Clock3, Flame, GraduationCap,
  LayoutDashboard, Menu, MoreHorizontal, Palette, Plus, Search,
  Settings, Target, Timer, Wallet, X, ArrowRight, BookMarked,
  CalendarCheck,
} from "lucide-react";
import { useTheme } from "./theme-provider";

type Priority = "High" | "Medium" | "Low";

type Task = {
  id: string | number;
  title: string;
  description?: string;
  category?: string;
  time?: string;
  priority?: Priority;
  done?: boolean;
  completed?: boolean;
  date?: string;
  dueDate?: string;
};

type CalendarEvent = {
  id: string | number;
  title: string;
  description?: string;
  date?: string;
  startDate?: string;
  startTime?: string;
  endTime?: string;
  time?: string;
  category?: string;
  repeat?: string;
  completedDates?: string[];
};

type TuitionSession = {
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

type FocusSession = {
  id: string;
  completedAt: string;
  durationSeconds: number;
};

type Topic = {
  id: string;
  name: string;
  studied?: boolean;
  completed?: boolean;
};

type Chapter = {
  id: string;
  name: string;
  topics: Topic[];
};

type Paper = {
  id: string;
  name: string;
  chapters: Chapter[];
};

type Subject = {
  id: string;
  name: string;
  papers: Paper[];
};

type ScheduleItem = {
  id: string;
  title: string;
  subtitle: string;
  start: string;
  end?: string;
  category: string;
  type: "Calendar" | "Tuition";
  path: string;
};

const TASK_KEY = "jash-daily-priorities-v1";
const CALENDAR_KEY = "jash-calendar-events-v3";
const TUITION_KEY = "jash-tuition-timetable-v1";
const ACADEMIC_KEY = "jash-academic-center-v1";
const FOCUS_KEY = "jash-focus-sessions-v1";

const navigation = [
  {
    heading: "WORKSPACE",
    items: [
      { label: "Dashboard", path: "/", icon: LayoutDashboard },
      { label: "Calendar", path: "/calendar", icon: CalendarDays },
      { label: "Tasks & Focus", path: "/priorities", icon: Target },
      { label: "Tuition Timetable", path: "/tuition", icon: GraduationCap },
    ],
  },
  {
    heading: "ACADEMIC",
    items: [
      { label: "Academic Center", path: "/academic", icon: BookOpen },
      { label: "Medical Library", path: "/library", icon: BookMarked },
      { label: "Examinations", path: "/examinations", icon: GraduationCap },
    ],
  },
  {
    heading: "PERSONAL",
    items: [
      { label: "Health & Fitness", path: "/health", icon: Activity },
      { label: "Finance", path: "/finance", icon: Wallet },
      { label: "Goals & Habits", path: "/goal", icon: Flame },
      { label: "Settings", path: "/settings", icon: Settings },
    ],
  },
];

function readStorage<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

function dhakaDateKey(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function todayLabel() {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(new Date());
}

function dhakaWeekday() {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    timeZone: "Asia/Dhaka",
  }).format(new Date());
}

function formatFocusTime(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function isTaskDone(task: Task) {
  return Boolean(task.completed ?? task.done);
}

function getTaskDate(task: Task) {
  return task.dueDate || task.date || "";
}

function getEventDate(event: CalendarEvent) {
  return event.date || event.startDate || "";
}

function getEventTime(event: CalendarEvent) {
  return event.startTime || event.time || "";
}

function isEventToday(event: CalendarEvent, today: string) {
  const date = getEventDate(event);
  if (date === today) return true;

  if (event.repeat === "daily") return true;

  if (event.repeat === "weekly" && date) {
    const eventDay = new Date(`${date}T12:00:00`).getDay();
    const todayDay = new Date(`${today}T12:00:00`).getDay();
    return eventDay === todayDay;
  }

  return false;
}

function getTopics(subjects: Subject[]): Topic[] {
  return subjects.flatMap((subject) =>
    (subject.papers || []).flatMap((paper) =>
      (paper.chapters || []).flatMap((chapter) => chapter.topics || [])
    )
  );
}

function getTodayTuition(sessions: TuitionSession[]): TuitionSession[] {
  const today = dhakaDateKey();
  const weekday = dhakaWeekday();

  return sessions.filter((session) => {
    if (session.type === "weekly") {
      return (session.days || []).includes(weekday);
    }
    return session.date === today;
  });
}

function isValidTime(value: string) {
  return /^\d{2}:\d{2}$/.test(value);
}

export default function Home() {
  const { theme, setTheme } = useTheme();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [tuitionSessions, setTuitionSessions] = useState<TuitionSession[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [sessions, setSessions] = useState<FocusSession[]>([]);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [expandedSubject, setExpandedSubject] = useState<string | null>(null);

  const today = dhakaDateKey();

  useEffect(() => {
    const loadData = () => {
      setTasks(readStorage<Task[]>(TASK_KEY, []));
      setEvents(readStorage<CalendarEvent[]>(CALENDAR_KEY, []));
      setTuitionSessions(readStorage<TuitionSession[]>(TUITION_KEY, []));
      setSubjects(readStorage<Subject[]>(ACADEMIC_KEY, []));
      setSessions(readStorage<FocusSession[]>(FOCUS_KEY, []));
    };

    loadData();

    window.addEventListener("focus", loadData);
    window.addEventListener("pageshow", loadData);
    window.addEventListener("storage", loadData);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") loadData();
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("focus", loadData);
      window.removeEventListener("pageshow", loadData);
      window.removeEventListener("storage", loadData);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const todayTasks = useMemo(
    () =>
      tasks.filter((task) => {
        const date = getTaskDate(task);
        return !date || date === today;
      }),
    [tasks, today]
  );

  const pendingTasks = todayTasks.filter((task) => !isTaskDone(task));
  const completedTasks = todayTasks.filter((task) => isTaskDone(task));

  const todayEvents = useMemo(
    () => events.filter((event) => isEventToday(event, today)),
    [events, today]
  );

  const todayTuition = useMemo(
    () => getTodayTuition(tuitionSessions),
    [tuitionSessions, today]
  );

  const todaySchedule = useMemo<ScheduleItem[]>(() => {
    const calendarItems: ScheduleItem[] = todayEvents.map((event) => ({
      id: `calendar-${event.id}`,
      title: event.title,
      subtitle: event.category || "Calendar activity",
      start: getEventTime(event),
      end: event.endTime || undefined,
      category: event.category || "Calendar",
      type: "Calendar",
      path: "/calendar",
    }));

    const tuitionItems: ScheduleItem[] = todayTuition.map((session) => ({
      id: `tuition-${session.id}`,
      title: `Teach ${session.student}`,
      subtitle: session.subject,
      start: session.start,
      end: session.end,
      category: "Tuition",
      type: "Tuition",
      path: "/tuition",
    }));

    return [...calendarItems, ...tuitionItems].sort((a, b) => {
      if (!isValidTime(a.start)) return 1;
      if (!isValidTime(b.start)) return -1;
      return a.start.localeCompare(b.start);
    });
  }, [todayEvents, todayTuition]);

  const todaySessions = sessions.filter(
    (session) => dhakaDateKey(new Date(session.completedAt)) === today
  );

  const todayFocusSeconds = todaySessions.reduce(
    (total, session) => total + session.durationSeconds,
    0
  );

  const totalFocusSeconds = sessions.reduce(
    (total, session) => total + session.durationSeconds,
    0
  );

  const allTopics = getTopics(subjects);
  const studiedTopics = allTopics.filter(
    (topic) => topic.studied || topic.completed
  );

  const academicProgress =
    allTopics.length > 0
      ? Math.round((studiedTopics.length / allTopics.length) * 100)
      : 0;

  const toggleTask = (id: string | number) => {
    const updated = tasks.map((task) => {
      if (task.id !== id) return task;
      const next = !isTaskDone(task);

      return {
        ...task,
        ...(task.completed !== undefined ? { completed: next } : {}),
        ...(task.done !== undefined || task.completed === undefined
          ? { done: next }
          : {}),
      };
    });

    setTasks(updated);
    localStorage.setItem(TASK_KEY, JSON.stringify(updated));
  };

  const toggleTopic = (
    subjectId: string,
    paperId: string,
    chapterId: string,
    topicId: string
  ) => {
    const updated = subjects.map((subject) => {
      if (subject.id !== subjectId) return subject;

      return {
        ...subject,
        papers: (subject.papers || []).map((paper) => {
          if (paper.id !== paperId) return paper;

          return {
            ...paper,
            chapters: (paper.chapters || []).map((chapter) => {
              if (chapter.id !== chapterId) return chapter;

              return {
                ...chapter,
                topics: (chapter.topics || []).map((topic) =>
                  topic.id === topicId
                    ? {
                        ...topic,
                        studied: !(topic.studied || topic.completed),
                        completed: !(topic.studied || topic.completed),
                      }
                    : topic
                ),
              };
            }),
          };
        }),
      };
    });

    setSubjects(updated);
    localStorage.setItem(ACADEMIC_KEY, JSON.stringify(updated));
  };

  const navigate = (path: string) => {
    setSidebarOpen(false);
    setSearchOpen(false);
    setNotificationsOpen(false);
    window.location.href = path;
  };

  const cycleTheme = () => {
    const themes = [
      "medical-classic",
      "medical-futuristic",
      "arctic-clinical",
      "surgical-night",
    ];

    const currentIndex = themes.indexOf(String(theme));
    const nextTheme = themes[(currentIndex + 1) % themes.length];
    setTheme(nextTheme as typeof theme);
  };

  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return [];

    const results: {
      title: string;
      subtitle: string;
      path: string;
      type: string;
    }[] = [];

    tasks.forEach((task) => {
      if (task.title.toLowerCase().includes(query)) {
        results.push({
          title: task.title,
          subtitle: `${task.category || "Task"} · ${
            isTaskDone(task) ? "Completed" : "Pending"
          }`,
          path: "/priorities",
          type: "Task",
        });
      }
    });

    events.forEach((event) => {
      if (event.title.toLowerCase().includes(query)) {
        results.push({
          title: event.title,
          subtitle: `${event.category || "Schedule"} · ${getEventDate(event)}`,
          path: "/calendar",
          type: "Event",
        });
      }
    });

    tuitionSessions.forEach((session) => {
      const text = `${session.student} ${session.subject}`.toLowerCase();
      if (text.includes(query)) {
        results.push({
          title: `${session.student} — ${session.subject}`,
          subtitle: session.type === "weekly"
            ? `Weekly tuition · ${(session.days || []).join(", ")}`
            : `One-time tuition · ${session.date}`,
          path: "/tuition",
          type: "Tuition",
        });
      }
    });

    subjects.forEach((subject) => {
      if (subject.name.toLowerCase().includes(query)) {
        results.push({
          title: subject.name,
          subtitle: "Academic subject",
          path: "/academic",
          type: "Subject",
        });
      }

      (subject.papers || []).forEach((paper) => {
        if (paper.name.toLowerCase().includes(query)) {
          results.push({
            title: paper.name,
            subtitle: subject.name,
            path: "/academic",
            type: "Paper",
          });
        }

        (paper.chapters || []).forEach((chapter) => {
          if (chapter.name.toLowerCase().includes(query)) {
            results.push({
              title: chapter.name,
              subtitle: `${subject.name} · ${paper.name}`,
              path: "/academic",
              type: "Chapter",
            });
          }

          (chapter.topics || []).forEach((topic) => {
            if (topic.name.toLowerCase().includes(query)) {
              results.push({
                title: topic.name,
                subtitle: `${subject.name} · ${chapter.name}`,
                path: "/academic",
                type: "Topic",
              });
            }
          });
        });
      });
    });

    return results.slice(0, 15);
  }, [searchQuery, tasks, events, tuitionSessions, subjects]);

  const priorityColor = (priority?: Priority) => {
    if (priority === "High") return "#d46b70";
    if (priority === "Medium") return "#d4a45d";
    return "var(--muted)";
  };

  return (
    <div className="app dashboard-app">
      <style jsx global>{`
        .dashboard-app {
          min-height: 100vh;
          background: var(--bg);
          color: var(--text);
        }

        .dashboard-app .sidebar-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          margin-bottom: 20px;
        }

        .dashboard-app .brand {
          padding-bottom: 0;
        }

        .dashboard-app .sidebar-content {
          flex: 1;
          overflow-y: auto;
        }

        .dashboard-app .sidebar-footer {
          margin-top: auto;
          padding-top: 18px;
        }

        .dashboard-app .sidebar-profile {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px;
          border-radius: 12px;
          background: var(--panel);
          border: 1px solid var(--border);
        }

        .dashboard-app .profile-avatar {
          width: 35px;
          height: 35px;
          display: grid;
          place-items: center;
          border-radius: 50%;
          background: var(--accent);
          color: white;
          font-weight: 800;
          border: 0;
          flex-shrink: 0;
        }

        .dashboard-app .profile-details {
          flex: 1;
          min-width: 0;
        }

        .dashboard-app .profile-details strong,
        .dashboard-app .profile-details span {
          display: block;
          font-size: 12px;
        }

        .dashboard-app .profile-details span {
          color: var(--muted);
          font-size: 10px;
          margin-top: 3px;
        }

        .dashboard-app .sidebar-overlay {
          display: none;
        }

        .dashboard-app .dashboard-logo {
          width: 105px;
          height: 105px;
          object-fit: contain;
          display: block;
        }

        .dashboard-app .dashboard-brand {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .dashboard-app .welcome-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 24px;
        }

        .dashboard-app .section-heading {
          margin-bottom: 13px;
        }

        .dashboard-app .section-heading h2 {
          margin: 0;
          font-size: 18px;
        }

        .dashboard-app .overview-grid {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 12px;
          margin-bottom: 20px;
        }

        .dashboard-app .overview-card {
          min-width: 0;
          padding: 16px;
          border: 1px solid var(--border);
          border-radius: 14px;
          background: var(--panel);
        }

        .dashboard-app .overview-card .overview-value {
          font-size: 25px;
          font-weight: 700;
          margin-top: 10px;
          overflow-wrap: anywhere;
        }

        .dashboard-app .overview-label {
          color: var(--muted);
          font-size: 12px;
        }

        .dashboard-app .focus-performance {
          padding: 17px;
          margin-bottom: 20px;
        }

        .dashboard-app .focus-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
          margin-top: 14px;
        }

        .dashboard-app .focus-stat {
          padding: 12px;
          border-radius: 12px;
          background: var(--bg);
        }

        .dashboard-app .focus-stat strong {
          display: block;
          font-size: 20px;
          margin-top: 5px;
        }

        .dashboard-app .task-row {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 0;
          border-bottom: 1px solid var(--border);
        }

        .dashboard-app .task-row:last-child {
          border-bottom: 0;
        }

        .dashboard-app .task-row .task-info {
          min-width: 0;
          flex: 1;
        }

        .dashboard-app .task-row .task-info p {
          overflow-wrap: anywhere;
          font-size: 13px;
        }

        .dashboard-app .task-done {
          text-decoration: line-through;
          opacity: .55;
        }

        .dashboard-app .check-btn {
          width: 23px;
          height: 23px;
          border: 1px solid var(--muted);
          border-radius: 7px;
          background: transparent;
          color: white;
          display: grid;
          place-items: center;
          flex-shrink: 0;
        }

        .dashboard-app .check-btn.checked {
          background: var(--green);
          border-color: var(--green);
        }

        .dashboard-app .priority-indicator {
          font-size: 10px;
          flex-shrink: 0;
        }

        .dashboard-app .schedule-row {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 0;
          border-bottom: 1px solid var(--border);
        }

        .dashboard-app .schedule-row:last-child {
          border-bottom: 0;
        }

        .dashboard-app .schedule-time {
          min-width: 65px;
          font-size: 12px;
          color: var(--muted);
        }

        .dashboard-app .schedule-type {
          display: inline-block;
          margin-top: 4px;
          font-size: 10px;
          color: var(--accent);
        }

        .dashboard-app .academic-subject {
          padding: 13px 0;
          border-bottom: 1px solid var(--border);
        }

        .dashboard-app .academic-subject:last-child {
          border-bottom: 0;
        }

        .dashboard-app .topic-row {
          display: flex;
          align-items: center;
          gap: 9px;
          width: 100%;
          padding: 8px 4px;
          font-size: 13px;
          text-align: left;
          color: var(--text);
          background: transparent;
          border: 0;
          cursor: pointer;
        }

        .dashboard-app .dashboard-search {
          display: flex;
          align-items: center;
          gap: 9px;
          min-width: 210px;
          max-width: 330px;
          padding: 9px 12px;
          border: 1px solid var(--border);
          border-radius: 11px;
          background: var(--panel);
          color: var(--muted);
        }

        .dashboard-app .dashboard-search input {
          width: 100%;
          min-width: 0;
          border: 0;
          outline: 0;
          background: transparent;
          color: var(--text);
          font-size: 13px;
        }

        .dashboard-app .dashboard-search .search-open {
          display: none;
          background: transparent;
          border: 0;
          color: var(--text);
          padding: 0;
        }

        .dashboard-app .icon-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 39px;
          height: 39px;
          flex-shrink: 0;
          border: 1px solid var(--border);
          border-radius: 11px;
          background: var(--panel);
          color: var(--text);
          cursor: pointer;
        }

        .dashboard-app .mobile-menu-btn {
          display: none;
        }

        .dashboard-app .topbar-actions {
          display: flex;
          align-items: center;
          gap: 9px;
        }

        .dashboard-app .notification-panel {
          position: absolute;
          right: 0;
          top: 48px;
          width: min(300px, calc(100vw - 35px));
          padding: 16px;
          z-index: 120;
          border: 1px solid var(--border);
          border-radius: 14px;
          background: var(--panel);
          box-shadow: 0 12px 35px #0002;
        }

        .dashboard-app .progress-track {
          height: 7px;
          overflow: hidden;
          border-radius: 20px;
          background: var(--border);
        }

        .dashboard-app .progress-fill {
          height: 100%;
          border-radius: inherit;
          background: var(--accent);
        }

        .dashboard-app .empty-state {
          padding: 22px 12px;
          text-align: center;
          color: var(--muted);
          font-size: 13px;
        }

        .dashboard-app .panel-title {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }

        .dashboard-app .panel-heading-with-icon {
          display: flex;
          align-items: center;
          gap: 9px;
        }

        .dashboard-app .panel-heading-with-icon h3 {
          margin: 0;
          font-size: 15px;
        }

        .dashboard-app .panel-bottom-link {
          margin-top: 12px;
        }

        .dashboard-app .academic-progress-summary {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          margin: 18px 0 10px;
          flex-wrap: wrap;
        }

        .dashboard-app .academic-progress-summary strong {
          font-size: 20px;
        }

        .dashboard-app .subject-header {
          display: flex;
          align-items: center;
          gap: 12px;
          width: 100%;
          text-align: left;
          color: var(--text);
          background: transparent;
          border: 0;
          cursor: pointer;
        }

        .dashboard-app .subject-icon {
          width: 35px;
          height: 35px;
          display: grid;
          place-items: center;
          background: var(--bg);
          border-radius: 10px;
          flex-shrink: 0;
        }

        .dashboard-app .subject-info {
          flex: 1;
          min-width: 0;
        }

        .dashboard-app .subject-info strong,
        .dashboard-app .subject-info span {
          display: block;
        }

        .dashboard-app .subject-info strong {
          font-size: 13px;
        }

        .dashboard-app .subject-info span {
          margin-top: 3px;
        }

        .dashboard-app .subject-progress {
          margin-top: 7px;
        }

        .dashboard-app .subject-percent {
          font-size: 11px;
          color: var(--muted);
        }

        .dashboard-app .subject-topic-list {
          padding: 8px 0 0 46px;
        }

        .dashboard-app .paper-name,
        .dashboard-app .chapter-name {
          font-size: 11px;
          margin: 10px 0 5px;
        }

        .dashboard-app .chapter-name {
          color: var(--text);
          font-weight: 600;
        }

        .dashboard-app .topic-checked {
          color: var(--green);
          flex-shrink: 0;
        }

        .dashboard-app .search-backdrop {
          position: fixed;
          inset: 0;
          z-index: 300;
          display: grid;
          place-items: start center;
          padding: min(15vh, 100px) 16px 20px;
          background: #0009;
        }

        .dashboard-app .search-modal {
          width: min(620px, 100%);
          max-height: 75vh;
          overflow: hidden;
          background: var(--panel);
          border: 1px solid var(--border);
          border-radius: 16px;
          box-shadow: 0 20px 70px #0004;
        }

        .dashboard-app .search-modal-input {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 15px;
          border-bottom: 1px solid var(--border);
        }

        .dashboard-app .search-modal-input input {
          flex: 1;
          min-width: 0;
          border: 0;
          outline: 0;
          background: transparent;
          color: var(--text);
          font-size: 14px;
        }

        .dashboard-app .search-results {
          max-height: 55vh;
          overflow-y: auto;
        }

        .dashboard-app .search-result {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          width: 100%;
          padding: 12px 15px;
          text-align: left;
          border: 0;
          border-bottom: 1px solid var(--border);
          background: transparent;
          color: var(--text);
          cursor: pointer;
        }

        .dashboard-app .search-result:hover {
          background: var(--bg);
        }

        .dashboard-app .search-result-type {
          font-size: 10px;
          color: var(--accent);
          flex-shrink: 0;
        }

        .dashboard-app .search-modal-footer {
          display: flex;
          justify-content: space-between;
          padding: 10px 15px;
          color: var(--muted);
          font-size: 10px;
        }

        .dashboard-app .dashboard-footer {
          display: flex;
          justify-content: center;
          gap: 8px;
          padding: 25px 0 8px;
          color: var(--muted);
          font-size: 10px;
        }

        @media (max-width: 1050px) {
          .dashboard-app .overview-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        @media (max-width: 760px) {
          .dashboard-app .mobile-menu-btn {
            display: inline-flex;
          }

          .dashboard-app .sidebar-overlay {
            display: block;
            position: fixed;
            inset: 0;
            z-index: 1000;
            border: 0;
            background: #0009;
          }

          .dashboard-app .sidebar {
            position: fixed;
            top: 0;
            bottom: 0;
            left: 0;
            width: min(290px, 85vw);
            height: 100dvh;
            min-height: 100dvh;
            z-index: 1001;
            transform: translateX(-105%);
            transition: transform .25s ease;
            overflow-y: auto;
            background: var(--sidebar);
          }

          .dashboard-app .sidebar.open {
            transform: translateX(0);
          }

          .dashboard-app .main-area {
            width: 100%;
            min-width: 0;
          }

          .dashboard-app .topbar {
            padding: 0 15px;
          }

          .dashboard-app .dashboard-search {
            min-width: 0;
            width: 39px;
            height: 39px;
            padding: 0;
            justify-content: center;
            border: 0;
            background: transparent;
          }

          .dashboard-app .dashboard-search input,
          .dashboard-app .search-shortcut {
            display: none;
          }

          .dashboard-app .dashboard-search .search-open {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 39px;
            height: 39px;
          }

          .dashboard-app .overview-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 9px;
          }

          .dashboard-app .overview-card {
            padding: 12px;
          }

          .dashboard-app .overview-card .overview-value {
            font-size: 21px;
          }

          .dashboard-app .focus-performance {
            padding: 13px;
          }

          .dashboard-app .focus-stats {
            gap: 8px;
          }

          .dashboard-app .focus-stat {
            padding: 10px;
          }

          .dashboard-app .focus-stat strong {
            font-size: 17px;
          }

          .dashboard-app .welcome-row {
            align-items: center;
          }

          .dashboard-app .dashboard-logo {
            width: 85px;
            height: 85px;
          }

          .dashboard-app .topbar-actions {
            gap: 6px;
          }

          .dashboard-app .icon-btn {
            width: 36px;
            height: 36px;
          }

          .dashboard-app .dashboard-grid {
            grid-template-columns: minmax(0, 1fr);
          }
        }

        @media (max-width: 420px) {
          .dashboard-app .focus-stats {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }

          .dashboard-app .focus-stat strong {
            font-size: 15px;
          }

          .dashboard-app .content {
            padding: 20px 13px;
          }

          .dashboard-app .dashboard-footer {
            flex-wrap: wrap;
          }
        }
      `}</style>

      {sidebarOpen && (
        <button
          className="sidebar-overlay"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-header">
          <div className="brand">
            <div className="brand-mark">
              <Activity size={21} />
            </div>
            <div>
              <strong>JASH OS</strong>
              <span>PERSONAL WORKSPACE</span>
            </div>
          </div>

          <button
            className="icon-btn mobile-menu-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>

        <div className="sidebar-content">
          {navigation.map((group) => (
            <div className="nav-group" key={group.heading}>
              <p className="nav-heading">{group.heading}</p>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.path}
                    className={`nav-item ${item.path === "/" ? "active" : ""}`}
                    onClick={() => navigate(item.path)}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                    {item.path === "/" && <span className="active-dot" />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-profile">
            <div className="profile-avatar">J</div>
            <div className="profile-details">
              <strong>JASH</strong>
              <span>Medical Student</span>
            </div>
            <MoreHorizontal size={19} />
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-btn mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <div className="breadcrumb">
              <span>Workspace</span>
            </div>
          </div>

          <div className="topbar-actions">
            <div className="dashboard-search">
              <button
                className="search-open"
                onClick={() => setSearchOpen(true)}
                aria-label="Open search"
              >
                <Search size={17} />
              </button>
              <input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
                placeholder="Search workspace..."
                aria-label="Search workspace"
              />
              <span className="search-shortcut">Ctrl K</span>
            </div>

            <button
              className="icon-btn"
              onClick={cycleTheme}
              title="Change theme"
              aria-label="Change theme"
            >
              <Palette size={17} />
            </button>

            <div style={{ position: "relative" }}>
              <button
                className="icon-btn"
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                aria-label="Notifications"
                title="Notifications"
              >
                <Bell size={17} />
              </button>

              {notificationsOpen && (
                <div className="notification-panel">
                  <div className="panel-title">
                    <strong>Notifications</strong>
                    <button
                      className="icon-btn"
                      onClick={() => setNotificationsOpen(false)}
                      aria-label="Close notifications"
                    >
                      <X size={15} />
                    </button>
                  </div>
                  <p className="muted" style={{ fontSize: 13 }}>
                    You have no new notifications.
                  </p>
                </div>
              )}
            </div>

            <button
              className="profile-avatar top-avatar"
              onClick={() => navigate("/settings")}
              title="Account settings"
              aria-label="Account settings"
            >
              J
            </button>
          </div>
        </header>

        <div className="content">
          <section className="welcome-row">
            <div className="dashboard-brand">
              <img
                src="/jash-wolf-logo.png"
                alt="JASH OS wolf and stethoscope logo"
                className="dashboard-logo"
              />
              <p className="muted">{todayLabel()}</p>
            </div>

            <button
              className="primary-btn"
              onClick={() => navigate("/priorities")}
            >
              <Plus size={17} />
              Add task
            </button>
          </section>

          <section className="section-heading">
            <div>
              <h2>Today's overview</h2>
              <p className="muted">Your workspace at a glance.</p>
            </div>
          </section>

          <section className="overview-grid">
            <div className="overview-card">
              <div className="stat-top">
                <span className="overview-label">Pending tasks</span>
                <Target size={18} />
              </div>
              <div className="overview-value">{pendingTasks.length}</div>
              <span className="overview-label">Tasks to complete</span>
            </div>

            <div className="overview-card">
              <div className="stat-top">
                <span className="overview-label">Completed</span>
                <CheckCircle2 size={18} />
              </div>
              <div className="overview-value">{completedTasks.length}</div>
              <span className="overview-label">Tasks finished today</span>
            </div>

            <div className="overview-card">
              <div className="stat-top">
                <span className="overview-label">Calendar events</span>
                <CalendarDays size={18} />
              </div>
              <div className="overview-value">{todayEvents.length}</div>
              <span className="overview-label">Scheduled activities</span>
            </div>

            <div className="overview-card">
              <div className="stat-top">
                <span className="overview-label">Tuition classes</span>
                <GraduationCap size={18} />
              </div>
              <div className="overview-value">{todayTuition.length}</div>
              <span className="overview-label">Students to teach today</span>
            </div>

            <div className="overview-card">
              <div className="stat-top">
                <span className="overview-label">Focus time</span>
                <Clock3 size={18} />
              </div>
              <div className="overview-value">
                {formatFocusTime(todayFocusSeconds)}
              </div>
              <span className="overview-label">Today's study time</span>
            </div>
          </section>

          <section className="panel focus-performance">
            <div className="panel-title">
              <div>
                <div className="panel-heading-with-icon">
                  <Timer size={18} />
                  <h3>Focus performance</h3>
                </div>
                <p className="muted">Your completed Pomodoro sessions.</p>
              </div>
              <button className="text-btn" onClick={() => navigate("/focus")}>
                Open focus <ArrowRight size={15} />
              </button>
            </div>

            <div className="focus-stats">
              <div className="focus-stat">
                <span className="overview-label">Today</span>
                <strong>{todaySessions.length}</strong>
                <span className="overview-label">Sessions</span>
              </div>
              <div className="focus-stat">
                <span className="overview-label">Today's focus</span>
                <strong>{formatFocusTime(todayFocusSeconds)}</strong>
                <span className="overview-label">Study time</span>
              </div>
              <div className="focus-stat">
                <span className="overview-label">All time</span>
                <strong>{formatFocusTime(totalFocusSeconds)}</strong>
                <span className="overview-label">Total focus</span>
              </div>
            </div>
          </section>

          <section className="dashboard-grid">
            <div className="panel">
              <div className="panel-title">
                <div>
                  <div className="panel-heading-with-icon">
                    <Target size={18} />
                    <h3>Today's priorities</h3>
                  </div>
                  <p className="muted">{pendingTasks.length} tasks remaining</p>
                </div>
                <button
                  className="text-btn"
                  onClick={() => navigate("/priorities")}
                >
                  View all <ArrowRight size={15} />
                </button>
              </div>

              {todayTasks.length === 0 ? (
                <div className="empty-state">
                  <CheckCircle2 size={25} />
                  <p>No tasks added for today.</p>
                  <button
                    className="text-btn"
                    onClick={() => navigate("/priorities")}
                  >
                    Add your first task <ArrowRight size={14} />
                  </button>
                </div>
              ) : (
                <div className="task-list">
                  {todayTasks.slice(0, 6).map((task) => {
                    const done = isTaskDone(task);
                    return (
                      <div className="task-row" key={task.id}>
                        <button
                          className={`check-btn ${done ? "checked" : ""}`}
                          onClick={() => toggleTask(task.id)}
                          aria-label={done ? "Mark incomplete" : "Mark complete"}
                        >
                          {done && <Check size={14} />}
                        </button>

                        <div className="task-info">
                          <p className={done ? "task-done" : ""} style={{ margin: 0 }}>
                            {task.title}
                          </p>
                          <span className="muted">
                            {task.category || "General"}
                            {task.time ? ` · ${task.time}` : ""}
                          </span>
                        </div>

                        <span
                          className="priority-indicator"
                          style={{ color: priorityColor(task.priority) }}
                        >
                          {task.priority || "Medium"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="panel-bottom-link">
                <button
                  className="text-btn"
                  onClick={() => navigate("/priorities")}
                >
                  Manage priorities <ArrowRight size={14} />
                </button>
              </div>
            </div>

            <div className="panel">
              <div className="panel-title">
                <div>
                  <div className="panel-heading-with-icon">
                    <CalendarCheck size={18} />
                    <h3>Unified daily schedule</h3>
                  </div>
                  <p className="muted">
                    Calendar activities and your teaching sessions.
                  </p>
                </div>
              </div>

              {todaySchedule.length === 0 ? (
                <div className="empty-state">
                  <CalendarCheck size={25} />
                  <p>Your day is clear. Nothing scheduled yet.</p>
                  <button
                    className="text-btn"
                    onClick={() => navigate("/calendar")}
                  >
                    Open calendar <ArrowRight size={14} />
                  </button>
                </div>
              ) : (
                <div>
                  {todaySchedule.slice(0, 10).map((item) => (
                    <button
                      className="schedule-row"
                      key={item.id}
                      onClick={() => navigate(item.path)}
                      style={{
                        width: "100%",
                        textAlign: "left",
                        color: "var(--text)",
                        background: "transparent",
                        borderTop: 0,
                        borderLeft: 0,
                        borderRight: 0,
                        cursor: "pointer",
                      }}
                    >
                      <span className="schedule-time">
                        {item.start || "All day"}
                        {item.end ? `–${item.end}` : ""}
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <strong
                          style={{
                            fontSize: 13,
                            display: "block",
                            overflowWrap: "anywhere",
                          }}
                        >
                          {item.title}
                        </strong>
                        <span className="muted">{item.subtitle}</span>
                        <span className="schedule-type">
                          {item.type === "Tuition"
                            ? "Teaching session"
                            : item.category}
                        </span>
                      </div>
                      <ChevronRight size={16} className="muted" />
                    </button>
                  ))}
                </div>
              )}

              <div className="panel-bottom-link">
                <button
                  className="text-btn"
                  onClick={() => navigate("/tuition")}
                >
                  Manage tuition timetable <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </section>

          <section className="panel academic-panel" style={{ marginTop: 16 }}>
            <div className="panel-title">
              <div>
                <div className="panel-heading-with-icon">
                  <GraduationCap size={19} />
                  <h3>Academic workspace</h3>
                </div>
                <p className="muted">
                  Your subjects, chapters and study progress.
                </p>
              </div>
              <button
                className="text-btn"
                onClick={() => navigate("/academic")}
              >
                Open academic center <ArrowRight size={15} />
              </button>
            </div>

            <div className="academic-progress-summary">
              <div>
                <strong>{academicProgress}%</strong>
                <span className="muted"> Overall topic progress</span>
              </div>
              <span className="muted">
                {studiedTopics.length} / {allTopics.length} topics completed
              </span>
            </div>

            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${academicProgress}%` }}
              />
            </div>

            {subjects.length === 0 ? (
              <div className="empty-state">
                <BookOpen size={25} />
                <p>Your academic subjects will appear here.</p>
                <button
                  className="text-btn"
                  onClick={() => navigate("/academic")}
                >
                  Set up academic center <ArrowRight size={14} />
                </button>
              </div>
            ) : (
              <div className="academic-subject-list">
                {subjects.slice(0, 6).map((subject) => {
                  const subjectTopics = (subject.papers || []).flatMap(
                    (paper) =>
                      (paper.chapters || []).flatMap(
                        (chapter) => chapter.topics || []
                      )
                  );

                  const subjectCompleted = subjectTopics.filter(
                    (topic) => topic.studied || topic.completed
                  ).length;

                  const progress =
                    subjectTopics.length > 0
                      ? Math.round(
                          (subjectCompleted / subjectTopics.length) * 100
                        )
                      : 0;

                  const expanded = expandedSubject === subject.id;

                  return (
                    <div className="academic-subject" key={subject.id}>
                      <button
                        className="subject-header"
                        onClick={() =>
                          setExpandedSubject(expanded ? null : subject.id)
                        }
                      >
                        <div className="subject-icon">
                          <BookOpen size={17} />
                        </div>

                        <div className="subject-info">
                          <strong>{subject.name}</strong>
                          <span className="muted">
                            {subjectCompleted} / {subjectTopics.length} topics
                          </span>
                          <div className="progress-track subject-progress">
                            <div
                              className="progress-fill"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                        </div>

                        <span className="subject-percent">{progress}%</span>
                        {expanded ? (
                          <ChevronDown size={17} />
                        ) : (
                          <ChevronRight size={17} />
                        )}
                      </button>

                      {expanded && (
                        <div className="subject-topic-list">
                          {(subject.papers || []).map((paper) => (
                            <div key={paper.id}>
                              <p className="muted paper-name">{paper.name}</p>
                              {(paper.chapters || []).map((chapter) => (
                                <div key={chapter.id}>
                                  <p className="chapter-name">{chapter.name}</p>
                                  {(chapter.topics || []).map((topic) => {
                                    const isDone =
                                      topic.studied || topic.completed;

                                    return (
                                      <button
                                        className="topic-row"
                                        key={topic.id}
                                        onClick={() =>
                                          toggleTopic(
                                            subject.id,
                                            paper.id,
                                            chapter.id,
                                            topic.id
                                          )
                                        }
                                      >
                                        {isDone ? (
                                          <CheckCircle2
                                            size={16}
                                            className="topic-checked"
                                          />
                                        ) : (
                                          <Circle
                                            size={16}
                                            className="muted"
                                          />
                                        )}
                                        <span className={isDone ? "task-done" : ""}>
                                          {topic.name}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              ))}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="panel-bottom-link">
              <button
                className="text-btn"
                onClick={() => navigate("/academic")}
              >
                Continue studying <ArrowRight size={14} />
              </button>
            </div>
          </section>

          <footer className="dashboard-footer">
            <span>JASH OS</span>
            <span>Built for your medical journey.</span>
          </footer>
        </div>
      </main>

      {searchOpen && (
        <div
          className="modal-backdrop search-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSearchOpen(false);
          }}
        >
          <div className="search-modal">
            <div className="search-modal-input">
              <Search size={19} />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks, events, tuition, topics..."
              />
              <button
                className="icon-btn"
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery("");
                }}
                aria-label="Close search"
              >
                <X size={17} />
              </button>
            </div>

            <div className="search-results">
              {!searchQuery.trim() ? (
                <div className="empty-state">
                  Search tasks, calendar, tuition and academic topics.
                </div>
              ) : searchResults.length === 0 ? (
                <div className="empty-state">
                  No results found for "{searchQuery}".
                </div>
              ) : (
                searchResults.map((result, index) => (
                  <button
                    key={`${result.type}-${index}`}
                    className="search-result"
                    onClick={() => navigate(result.path)}
                  >
                    <div>
                      <strong>{result.title}</strong>
                      <p className="muted" style={{ margin: "4px 0 0" }}>
                        {result.subtitle}
                      </p>
                    </div>
                    <span className="search-result-type">{result.type}</span>
                  </button>
                ))
              )}
            </div>

            <div className="search-modal-footer">
              <span>Search across your workspace</span>
              <span>ESC to close</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
