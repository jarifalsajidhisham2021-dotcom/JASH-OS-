 "use client";

import { useMemo, useState } from "react";
import {
  Activity, BookOpen, CalendarDays, Check, ChevronDown, Clock3,
  GraduationCap, LayoutDashboard, Menu, Moon, MoreHorizontal,
  Plus, Search, Settings, ShieldCheck, Sparkles, Sun, Target,
  Wallet, Dumbbell, Languages, BriefcaseMedical, FolderOpen,
  BookHeart, Bell, CircleHelp, X
} from "lucide-react";

type Task = { id: number; title: string; category: string; time: string; priority: "High" | "Medium" | "Low"; done: boolean };

const initialTasks: Task[] = [
  { id: 1, title: "Revise acute inflammation", category: "Pathology", time: "08:00 – 09:00", priority: "High", done: false },
  { id: 2, title: "Bacterial culture media", category: "Microbiology", time: "10:30 – 11:15", priority: "High", done: false },
  { id: 3, title: "Community diagnosis notes", category: "Community Medicine", time: "16:00 – 16:45", priority: "Medium", done: true },
  { id: 4, title: "English speaking practice", category: "Communication", time: "20:00 – 20:20", priority: "Low", done: false }
];

const navGroups = [
  { heading: "WORKSPACE", items: [
    { label: "Dashboard", icon: LayoutDashboard },
    { label: "Calendar & Schedule", icon: CalendarDays },
    { label: "Tasks & Focus", icon: Clock3 }
  ]},
  { heading: "ACADEMICS", items: [
    { label: "MBBS Academic Center", icon: GraduationCap },
    { label: "Medical Library", icon: BookOpen },
    { label: "Examinations", icon: ShieldCheck }
  ]},
  { heading: "PERSONAL", items: [
    { label: "Health & Fitness", icon: Dumbbell },
    { label: "Finance", icon: Wallet },
    { label: "Goals & Habits", icon: Target },
    { label: "English & Communication", icon: Languages },
    { label: "Career Development", icon: BriefcaseMedical },
    { label: "Journal & Documents", icon: BookHeart }
  ]}
];

function todayLabel() {
  return new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(new Date());
}

export default function Home() {
  const [tasks, setTasks] = useState(initialTasks);
  const [active, setActive] = useState("Dashboard");
  const [dark, setDark] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [newTask, setNewTask] = useState("");
  const [notice, setNotice] = useState("Phase 1 preview · Sample data only");
  const completed = tasks.filter(t => t.done).length;
  const progress = tasks.length ? Math.round(completed / tasks.length * 100) : 0;
  const greeting = useMemo(() => {
    return "Welcome back";
  }, []);

  function addTask() {
    if (!newTask.trim()) return;
    setTasks(prev => [...prev, { id: Date.now(), title: newTask.trim(), category: "Personal", time: "Unscheduled", priority: "Medium", done: false }]);
    setNewTask(""); setShowAdd(false); setNotice("Task added to this preview.");
  }

  return (
    <main className={dark ? "app dark" : "app light"}>
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="brand"><div className="brand-mark">J</div><div><strong>JASH OS</strong><span>PERSONAL WORKSPACE</span></div><button className="mobile-close" onClick={() => setSidebarOpen(false)} aria-label="Close menu"><X size={18}/></button></div>
        <div className="profile"><div className="avatar">H</div><div><strong>My Workspace</strong><span>Personal account</span></div><ChevronDown size={15}/></div>
        {navGroups.map(group => <div className="nav-group" key={group.heading}><div className="nav-heading">{group.heading}</div>{group.items.map(item => <button key={item.label} className={`nav-item ${active === item.label ? "selected" : ""}`} onClick={() => {setActive(item.label); setSidebarOpen(false); if(item.label !== "Dashboard") setNotice(`${item.label} module is planned for a later phase.`);}}><item.icon size={17}/><span>{item.label}</span></button>)}</div>)}
        <div className="sidebar-bottom"><button className="nav-item" onClick={() => setNotice("Settings module will be added in a later phase.")}><Settings size={17}/>Settings</button><div className="version">JASH OS · FOUNDATION 0.1</div></div>
      </aside>

      {sidebarOpen && <button className="scrim" onClick={() => setSidebarOpen(false)} aria-label="Close navigation"/>}
      <section className="main-area">
        <header className="topbar">
          <div className="top-left"><button className="icon-btn mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Open menu"><Menu/></button><div className="breadcrumb">Workspace <span>/</span> <b>{active}</b></div></div>
          <div className="top-actions"><div className="searchbox"><Search size={16}/><span>Search your workspace</span><kbd>⌘ K</kbd></div><button className="icon-btn" onClick={() => setDark(!dark)} aria-label="Toggle theme">{dark ? <Sun size={18}/> : <Moon size={18}/>}</button><button className="icon-btn" onClick={() => setNotice("You are all caught up. Notifications will be connected in a later phase.")} aria-label="Notifications"><Bell size={18}/></button><div className="avatar small">H</div></div>
        </header>

        <div className="content">
          <div className="welcome-row"><div><div className="eyebrow">Personal workspace</div><h1>{greeting}, welcome back.</h1><p className="muted">A clear plan makes a productive day. Let's get started.</p></div><button className="primary-btn" onClick={() => setShowAdd(true)}><Plus size={17}/> Add task</button></div>

          {notice && <div className="notice"><Sparkles size={15}/><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss"><X size={14}/></button></div>}

          <div className="section-head"><div><h2>Today's overview</h2><p className="muted">Your essentials at a glance</p></div><button className="text-btn" onClick={() => setNotice("Calendar views will be available in Phase 2.")}>View calendar <span>→</span></button></div>
          <div className="stats-grid">
            <div className="stat-card"><div className="stat-top"><span>Tasks completed</span><span className="stat-icon purple"><Check size={17}/></span></div><div className="stat-value">{completed}<small> / {tasks.length}</small></div><div className="progress"><i style={{width: `${progress}%`}}/></div><div className="stat-foot">{progress}% of today's tasks</div></div>
            <div className="stat-card"><div className="stat-top"><span>Focused study</span><span className="stat-icon blue"><Clock3 size={17}/></span></div><div className="stat-value">0<small>h 00m</small></div><div className="stat-foot">Timer integration · Phase 2</div></div>
            <div className="stat-card"><div className="stat-top"><span>Academic progress</span><span className="stat-icon green"><GraduationCap size={17}/></span></div><div className="stat-value">—<small> %</small></div><div className="stat-foot">Connect your subject topics</div></div>
            <div className="stat-card"><div className="stat-top"><span>Upcoming exams</span><span className="stat-icon orange"><CalendarDays size={17}/></span></div><div className="stat-value">—</div><div className="stat-foot">No exam dates added yet</div></div>
          </div>

          <div className="dashboard-grid">
            <section className="panel tasks-panel"><div className="panel-head"><div><h2>Today's tasks</h2><p className="muted">Keep your priorities moving</p></div><button className="dots" onClick={() => setNotice("Task filters and sorting are planned for Phase 2.")}><MoreHorizontal/></button></div>
              <div className="task-list">{tasks.map(task => <div className={`task-row ${task.done ? "is-done" : ""}`} key={task.id}><button className={`check ${task.done ? "checked" : ""}`} onClick={() => setTasks(prev => prev.map(t => t.id === task.id ? {...t, done: !t.done} : t))} aria-label={task.done ? "Mark incomplete" : "Mark complete"}>{task.done && <Check size={13}/>}</button><div className="task-main"><strong>{task.title}</strong><span>{task.category} <i>·</i> {task.time}</span></div><span className={`priority ${task.priority.toLowerCase()}`}>{task.priority}</span></div>)}</div>
              <button className="add-inline" onClick={() => setShowAdd(true)}><Plus size={15}/> Add another task</button>
            </section>
            <section className="panel focus-panel"><div className="panel-head"><div><h2>Focus session</h2><p className="muted">A little progress adds up</p></div><span className="stat-icon blue"><Clock3 size={17}/></span></div><div className="focus-circle"><div><strong>25:00</strong><span>FOCUS TIME</span></div></div><div className="focus-caption">Pomodoro timer is coming in Phase 2.</div><button className="secondary-btn" onClick={() => setNotice("The working focus timer will be implemented in Phase 2.")}>Prepare a session</button></section>
          </div>

          <div className="bottom-grid">
            <section className="panel"><div className="panel-head"><div><h2>Academic workspace</h2><p className="muted">Your current MBBS subjects</p></div><GraduationCap className="muted-icon"/></div><div className="subject-list"><div><span className="subject-dot p1"/>Pathology <b>Ready to set up</b></div><div><span className="subject-dot p2"/>Microbiology <b>Ready to set up</b></div><div><span className="subject-dot p3"/>Community Medicine <b>Ready to set up</b></div></div><button className="text-btn" onClick={() => {setActive("MBBS Academic Center"); setNotice("Subject and topic setup will be implemented in Phase 2.");}}>Open academic center →</button></section>
            <section className="panel assistant-panel"><div className="assistant-orb"><Sparkles size={20}/></div><div><h2>Your AI assistant</h2><p className="muted">Your planning partner will help you prioritize, review progress and make smarter schedules.</p><button className="text-btn" onClick={() => setNotice("AI assistant integration is planned after the core foundation is ready.")}>Explore assistant →</button></div></section>
          </div>
          <footer>JASH OS <span>·</span> Built around your goals <span>·</span> Phase 1 foundation preview</footer>
        </div>
      </section>

      {showAdd && <div className="modal-backdrop" onClick={() => setShowAdd(false)}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-head"><h2>Add a task</h2><button className="icon-btn" onClick={() => setShowAdd(false)}><X size={18}/></button></div><label htmlFor="task">Task name</label><input id="task" autoFocus value={newTask} onChange={e => setNewTask(e.target.value)} onKeyDown={e => e.key === "Enter" && addTask()} placeholder="e.g. Revise cardiovascular pathology"/><div className="modal-actions"><button className="secondary-btn" onClick={() => setShowAdd(false)}>Cancel</button><button className="primary-btn" onClick={addTask}>Add task</button></div></div></div>}
    </main>
  );
}
