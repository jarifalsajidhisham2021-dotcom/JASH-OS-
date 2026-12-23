
"use client";

import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";

type Topic = {
  id: string;
  name: string;
  studied: boolean;
  revisions: number;
  questionsSolved: number;
};

type Chapter = { id: string; name: string; topics: Topic[] };
type Paper = { id: string; name: string; chapters: Chapter[] };
type Subject = {
  id: string;
  name: string;
  color: string;
  papers: Paper[];
  topics?: Topic[];
};

const STORAGE_KEY = "jash-academic-center-v1";

const COLORS = [
  "#A95770",
  "#428D9C",
  "#8B79B8",
  "#B28B48",
  "#558C75",
  "#647FAD",
];

const initialSubjects: Subject[] = [
  { id: "pathology", name: "Pathology", color: "#A95770", papers: [] },
  { id: "microbiology", name: "Microbiology", color: "#428D9C", papers: [] },
  { id: "community", name: "Community Medicine", color: "#8B79B8", papers: [] },
];

const makeId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

function normalizeSubjects(data: any[]): Subject[] {
  return data.map((raw, index) => {
    const subject: Subject = {
      id: raw.id || makeId(),
      name: raw.name || "Untitled Subject",
      color: raw.color || COLORS[index % COLORS.length],
      papers: [],
    };

    if (Array.isArray(raw.papers)) {
      subject.papers = raw.papers.map((paper: any) => ({
        id: paper.id || makeId(),
        name: paper.name || "Untitled Paper",
        chapters: Array.isArray(paper.chapters)
          ? paper.chapters.map((chapter: any) => ({
              id: chapter.id || makeId(),
              name: chapter.name || "Untitled Chapter",
              topics: Array.isArray(chapter.topics)
                ? chapter.topics.map((topic: any) => ({
                    id: topic.id || makeId(),
                    name: topic.name || "Untitled Topic",
                    studied: Boolean(topic.studied),
                    revisions: Number(topic.revisions) || 0,
                    questionsSolved: Number(topic.questionsSolved) || 0,
                  }))
                : [],
            }))
          : [],
      }));
    }

    const oldTopics = Array.isArray(raw.topics) ? raw.topics : [];

    if (oldTopics.length > 0) {
      subject.papers.push({
        id: makeId(),
        name: "General Paper",
        chapters: [
          {
            id: makeId(),
            name: "General Topics",
            topics: oldTopics.map((topic: any) => ({
              id: topic.id || makeId(),
              name: topic.name || "Untitled Topic",
              studied: Boolean(topic.studied),
              revisions: Number(topic.revisions) || 0,
              questionsSolved: Number(topic.questionsSolved) || 0,
            })),
          },
        ],
      });
    }

    return subject;
  });
}

export default function AcademicPage() {
  const [subjects, setSubjects] = useState<Subject[]>(initialSubjects);
  const [loaded, setLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState("Overview");
  const [selectedSubject, setSelectedSubject] = useState("all");
  const [expandedPapers, setExpandedPapers] = useState<string[]>([]);
  const [expandedChapters, setExpandedChapters] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [modal, setModal] = useState<{
    type: "subject" | "paper" | "chapter" | "topic";
    subjectId?: string;
    paperId?: string;
    chapterId?: string;
    value: string;
    editing?: boolean;
    itemId?: string;
  } | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setSubjects(normalizeSubjects(parsed));
      }
    } catch (error) {
      console.error("Could not load Academic Center data", error);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(subjects));
    }
  }, [subjects, loaded]);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const allTopics = useMemo(
    () =>
      subjects.flatMap((subject) =>
        subject.papers.flatMap((paper) =>
          paper.chapters.flatMap((chapter) =>
            chapter.topics.map((topic) => ({
              ...topic,
              subjectId: subject.id,
              subjectName: subject.name,
              paperName: paper.name,
              chapterName: chapter.name,
            }))
          )
        )
      ),
    [subjects]
  );

  const totalTopics = allTopics.length;
  const completedTopics = allTopics.filter((t) => t.studied).length;
  const totalRevisions = allTopics.reduce((sum, t) => sum + t.revisions, 0);
  const totalQuestions = allTopics.reduce(
    (sum, t) => sum + t.questionsSolved,
    0
  );
  const progress =
    totalTopics === 0 ? 0 : Math.round((completedTopics / totalTopics) * 100);

  function updateSubjects(updater: (current: Subject[]) => Subject[]) {
    setSubjects((current) => updater(current));
  }

  function openAdd(
    type: "subject" | "paper" | "chapter" | "topic",
    subjectId?: string,
    paperId?: string,
    chapterId?: string
  ) {
    setModal({ type, subjectId, paperId, chapterId, value: "" });
    setMobileMenuOpen(false);
  }

  function openEdit(
    type: "subject" | "paper" | "chapter" | "topic",
    value: string,
    subjectId: string,
    paperId?: string,
    chapterId?: string,
    itemId?: string
  ) {
    setModal({
      type,
      value,
      subjectId,
      paperId,
      chapterId,
      editing: true,
      itemId,
    });
  }

  function saveModal() {
    if (!modal || !modal.value.trim()) return;
    const name = modal.value.trim();

    updateSubjects((current) => {
      if (modal.type === "subject") {
        if (modal.editing) {
          return current.map((s) =>
            s.id === modal.subjectId ? { ...s, name } : s
          );
        }

        return [
          ...current,
          {
            id: makeId(),
            name,
            color: COLORS[current.length % COLORS.length],
            papers: [],
          },
        ];
      }

      return current.map((subject) => {
        if (subject.id !== modal.subjectId) return subject;

        if (modal.type === "paper") {
          if (modal.editing) {
            return {
              ...subject,
              papers: subject.papers.map((paper) =>
                paper.id === modal.itemId ? { ...paper, name } : paper
              ),
            };
          }
          return {
            ...subject,
            papers: [...subject.papers, { id: makeId(), name, chapters: [] }],
          };
        }

        return {
          ...subject,
          papers: subject.papers.map((paper) => {
            if (paper.id !== modal.paperId) return paper;

            if (modal.type === "chapter") {
              if (modal.editing) {
                return {
                  ...paper,
                  chapters: paper.chapters.map((chapter) =>
                    chapter.id === modal.itemId ? { ...chapter, name } : chapter
                  ),
                };
              }
              return {
                ...paper,
                chapters: [
                  ...paper.chapters,
                  { id: makeId(), name, topics: [] },
                ],
              };
            }

            return {
              ...paper,
              chapters: paper.chapters.map((chapter) => {
                if (chapter.id !== modal.chapterId) return chapter;

                if (modal.editing) {
                  return {
                    ...chapter,
                    topics: chapter.topics.map((topic) =>
                      topic.id === modal.itemId ? { ...topic, name } : topic
                    ),
                  };
                }

                return {
                  ...chapter,
                  topics: [
                    ...chapter.topics,
                    {
                      id: makeId(),
                      name,
                      studied: false,
                      revisions: 0,
                      questionsSolved: 0,
                    },
                  ],
                };
              }),
            };
          }),
        };
      });
    });

    setModal(null);
  }

  function deleteItem(
    type: "subject" | "paper" | "chapter" | "topic",
    subjectId: string,
    paperId?: string,
    chapterId?: string,
    itemId?: string
  ) {
    const message =
      "Delete this " +
      type +
      "? Its nested content and progress will also be deleted.";

    if (!window.confirm(message)) return;

    updateSubjects((current) => {
      if (type === "subject") {
        return current.filter((s) => s.id !== subjectId);
      }

      return current.map((subject) => {
        if (subject.id !== subjectId) return subject;

        if (type === "paper") {
          return {
            ...subject,
            papers: subject.papers.filter((p) => p.id !== itemId),
          };
        }

        return {
          ...subject,
          papers: subject.papers.map((paper) => {
            if (paper.id !== paperId) return paper;

            if (type === "chapter") {
              return {
                ...paper,
                chapters: paper.chapters.filter((c) => c.id !== itemId),
              };
            }

            return {
              ...paper,
              chapters: paper.chapters.map((chapter) =>
                chapter.id === chapterId
                  ? {
                      ...chapter,
                      topics: chapter.topics.filter((t) => t.id !== itemId),
                    }
                  : chapter
              ),
            };
          }),
        };
      });
    });
  }

  function updateTopic(
    subjectId: string,
    paperId: string,
    chapterId: string,
    topicId: string,
    changes: Partial<Topic>
  ) {
    updateSubjects((current) =>
      current.map((subject) =>
        subject.id !== subjectId
          ? subject
          : {
              ...subject,
              papers: subject.papers.map((paper) =>
                paper.id !== paperId
                  ? paper
                  : {
                      ...paper,
                      chapters: paper.chapters.map((chapter) =>
                        chapter.id !== chapterId
                          ? chapter
                          : {
                              ...chapter,
                              topics: chapter.topics.map((topic) =>
                                topic.id === topicId
                                  ? { ...topic, ...changes }
                                  : topic
                              ),
                            }
                      ),
                    }
              ),
            }
      )
    );
  }

  function toggleExpanded(
    id: string,
    list: string[],
    setter: (value: string[]) => void
  ) {
    setter(
      list.includes(id) ? list.filter((item) => item !== id) : [...list, id]
    );
  }

  function navigateTo(tab: string) {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  }

  function selectSubject(subjectId: string) {
    setSelectedSubject(subjectId);
    setActiveTab("Curriculum");
    setMobileMenuOpen(false);
  }

  const visibleSubjects =
    selectedSubject === "all"
      ? subjects
      : subjects.filter((s) => s.id === selectedSubject);

  const filteredTopics = allTopics.filter((topic) => {
    const matchesSearch = [
      topic.name,
      topic.subjectName,
      topic.paperName,
      topic.chapterName,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesSubject =
      selectedSubject === "all" || topic.subjectId === selectedSubject;

    return matchesSearch && matchesSubject;
  });

  if (!loaded) {
    return (
      <div className="academic-loading">
        <div className="loading-mark">J</div>
        <p>Preparing your Academic Center...</p>
        <style jsx>{`
          .academic-loading {
            min-height: 100vh;
            background: var(--bg, #202329);
            color: var(--text, #f5f5f5);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 12px;
            font-family: Arial, sans-serif;
          }
          .loading-mark {
            width: 48px;
            height: 48px;
            border-radius: 15px;
            background: var(--accent, #713542);
            color: white;
            display: grid;
            place-items: center;
            font-size: 25px;
            font-weight: 800;
          }
        `}</style>
      </div>
    );
  }

  return (
    <main className="academic-shell">
      {mobileMenuOpen && (
        <button
          className="sidebar-overlay"
          aria-label="Close navigation menu"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <aside
        className={`sidebar ${mobileMenuOpen ? "sidebar-open" : ""}`}
        aria-label="Academic navigation"
        aria-hidden={!mobileMenuOpen && undefined}
      >
        <div className="sidebar-mobile-top">
          <span>MENU</span>
          <button
            className="sidebar-close"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
          >
            ×
          </button>
        </div>

        <div className="brand">
          <div className="brand-icon">J</div>
          <div>
            <strong>JASH OS</strong>
            <span>ACADEMIC CENTER</span>
          </div>
        </div>

        <div className="side-label">WORKSPACE</div>

        {["Overview", "Curriculum", "Question Bank"].map((tab) => (
          <button
            key={tab}
            className={`nav-item ${activeTab === tab ? "active" : ""}`}
            onClick={() => navigateTo(tab)}
          >
            <span className="nav-icon">
              {tab === "Overview" ? "▦" : tab === "Curriculum" ? "☷" : "✎"}
            </span>
            {tab}
            {activeTab === tab && <span className="nav-dot" />}
          </button>
        ))}

        <div className="side-label subjects-label">MY SUBJECTS</div>

        <button
          className={`subject-nav ${selectedSubject === "all" ? "selected" : ""}`}
          onClick={() => selectSubject("all")}
        >
          <span className="subject-dot all-dot" />
          All subjects
        </button>

        {subjects.map((subject) => (
          <button
            key={subject.id}
            className={`subject-nav ${
              selectedSubject === subject.id ? "selected" : ""
            }`}
            onClick={() => selectSubject(subject.id)}
          >
            <span
              className="subject-dot"
              style={{ background: subject.color }}
            />
            {subject.name}
          </button>
        ))}

        <button
          className="add-subject-side"
          onClick={() => openAdd("subject")}
        >
          + Add subject
        </button>

        <div className="sidebar-bottom">
          <div className="profile-avatar">J</div>
          <div>
            <strong>My Workspace</strong>
            <span>Personal learning space</span>
          </div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="topbar-title">
            <button
              className="mobile-menu-button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              <span />
              <span />
              <span />
            </button>

            <div>
              <div className="breadcrumb">JASH OS / ACADEMICS</div>
              <h1>Academic Center</h1>
              <p>Your medical learning workspace.</p>
            </div>
          </div>

          <div className="top-actions">
            <span className="saved-indicator">
              <span /> Saved locally
            </span>
            <button className="primary-btn" onClick={() => openAdd("subject")}>
              + New Subject
            </button>
          </div>
        </header>

        <div className="content">
          {activeTab === "Overview" && (
            <>
              <div className="welcome-row">
                <div>
                  <div className="eyebrow">YOUR LEARNING OVERVIEW</div>
                  <h2>Build knowledge, one topic at a time.</h2>
                  <p>
                    Organise your subjects, follow your progress and keep
                    revision moving.
                  </p>
                </div>
                <div
                  className="progress-ring"
                  style={
                    {
                      "--progress": `${progress * 3.6}deg`,
                    } as CSSProperties
                  }
                >
                  <div>
                    <strong>{progress}%</strong>
                    <span>COMPLETE</span>
                  </div>
                </div>
              </div>

              <div className="stats-grid">
                <Stat label="TOTAL TOPICS" value={totalTopics} icon="▤" />
                <Stat
                  label="COMPLETED"
                  value={completedTopics}
                  icon="✓"
                  accent="#55B99B"
                />
                <Stat
                  label="REVISIONS"
                  value={totalRevisions}
                  icon="↻"
                  accent="#D4AE69"
                />
                <Stat
                  label="QUESTIONS SOLVED"
                  value={totalQuestions}
                  icon="✎"
                  accent="#76A8D4"
                />
              </div>

              <section className="panel overall-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Overall academic progress</h3>
                    <p>Completed topics across all subjects</p>
                  </div>
                  <strong>
                    {completedTopics} / {totalTopics}
                  </strong>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </section>

              <div className="section-heading">
                <div>
                  <h3>Your subjects</h3>
                  <p>Choose a subject to explore its curriculum.</p>
                </div>
                <button
                  className="text-btn"
                  onClick={() => {
                    setSelectedSubject("all");
                    setActiveTab("Curriculum");
                  }}
                >
                  View curriculum →
                </button>
              </div>

              <div className="subject-grid">
                {subjects.map((subject) => {
                  const topics = subject.papers.flatMap((p) =>
                    p.chapters.flatMap((c) => c.topics)
                  );
                  const done = topics.filter((t) => t.studied).length;
                  const percent = topics.length
                    ? Math.round((done / topics.length) * 100)
                    : 0;

                  return (
                    <button
                      key={subject.id}
                      className="subject-card"
                      onClick={() => selectSubject(subject.id)}
                    >
                      <div className="subject-card-top">
                        <div
                          className="subject-symbol"
                          style={{
                            background: `${subject.color}20`,
                            color: subject.color,
                          }}
                        >
                          ✦
                        </div>
                        <span className="card-arrow">↗</span>
                      </div>
                      <h3>{subject.name}</h3>
                      <p>
                        {subject.papers.length} papers · {topics.length} topics
                      </p>
                      <div className="subject-progress-label">
                        <span>Progress</span>
                        <strong>{percent}%</strong>
                      </div>
                      <div className="progress-track small">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${percent}%`,
                            background: subject.color,
                          }}
                        />
                      </div>
                    </button>
                  );
                })}

                <button
                  className="add-subject-card"
                  onClick={() => openAdd("subject")}
                >
                  <span>＋</span>
                  <strong>Add a subject</strong>
                  <small>Expand your curriculum</small>
                </button>
              </div>
            </>
          )}

          {activeTab === "Curriculum" && (
            <>
              <div className="section-heading curriculum-heading">
                <div>
                  <div className="eyebrow">CURRICULUM MANAGER</div>
                  <h2>Subject hierarchy</h2>
                  <p>
                    Organise your learning from papers to individual topics.
                  </p>
                </div>
                <button
                  className="primary-btn"
                  onClick={() => openAdd("subject")}
                >
                  + Add Subject
                </button>
              </div>

              <div className="filter-row">
                <select
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                >
                  <option value="all">All subjects</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <div className="search-box">
                  <span>⌕</span>
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search papers, chapters or topics..."
                  />
                </div>
              </div>

              {visibleSubjects.map((subject) => {
                const subjectTopics = subject.papers.flatMap((p) =>
                  p.chapters.flatMap((c) => c.topics)
                );
                const subjectDone = subjectTopics.filter(
                  (t) => t.studied
                ).length;

                return (
                  <section className="subject-section" key={subject.id}>
                    <div className="subject-section-head">
                      <div className="subject-title-wrap">
                        <span
                          className="large-subject-dot"
                          style={{ background: subject.color }}
                        />
                        <div>
                          <h3>{subject.name}</h3>
                          <p>
                            {subject.papers.length} papers ·{" "}
                            {subjectTopics.length} topics · {subjectDone}{" "}
                            completed
                          </p>
                        </div>
                      </div>
                      <div className="item-actions">
                        <button
                          onClick={() =>
                            openEdit(
                              "subject",
                              subject.name,
                              subject.id,
                              undefined,
                              undefined,
                              subject.id
                            )
                          }
                        >
                          Edit
                        </button>
                        <button
                          className="danger-text"
                          onClick={() => deleteItem("subject", subject.id)}
                        >
                          Delete
                        </button>
                        <button
                          className="outline-btn"
                          onClick={() => openAdd("paper", subject.id)}
                        >
                          + Add Paper
                        </button>
                      </div>
                    </div>

                    {subject.papers
                      .filter((paper) =>
                        `${subject.name} ${paper.name}`
                          .toLowerCase()
                          .includes(search.toLowerCase())
                      )
                      .map((paper) => {
                        const paperOpen = expandedPapers.includes(paper.id);

                        return (
                          <div className="paper-card" key={paper.id}>
                            <div className="hierarchy-row paper-row">
                              <button
                                className="expand-btn"
                                onClick={() =>
                                  toggleExpanded(
                                    paper.id,
                                    expandedPapers,
                                    setExpandedPapers
                                  )
                                }
                              >
                                {paperOpen ? "⌄" : "›"}
                              </button>
                              <div className="hierarchy-icon paper-icon">▤</div>
                              <div className="hierarchy-info">
                                <strong>{paper.name}</strong>
                                <span>{paper.chapters.length} chapters</span>
                              </div>
                              <div className="item-actions">
                                <button
                                  onClick={() =>
                                    openEdit(
                                      "paper",
                                      paper.name,
                                      subject.id,
                                      undefined,
                                      undefined,
                                      paper.id
                                    )
                                  }
                                >
                                  Edit
                                </button>
                                <button
                                  className="danger-text"
                                  onClick={() =>
                                    deleteItem(
                                      "paper",
                                      subject.id,
                                      undefined,
                                      undefined,
                                      paper.id
                                    )
                                  }
                                >
                                  Delete
                                </button>
                                <button
                                  className="mini-add"
                                  onClick={() =>
                                    openAdd("chapter", subject.id, paper.id)
                                  }
                                >
                                  + Chapter
                                </button>
                              </div>
                            </div>

                            {paperOpen && (
                              <div className="chapter-list">
                                {paper.chapters
                                  .filter((chapter) =>
                                    `${paper.name} ${chapter.name}`
                                      .toLowerCase()
                                      .includes(search.toLowerCase())
                                  )
                                  .map((chapter) => {
                                    const chapterOpen =
                                      expandedChapters.includes(chapter.id);
                                    const done = chapter.topics.filter(
                                      (t) => t.studied
                                    ).length;

                                    return (
                                      <div
                                        className="chapter-card"
                                        key={chapter.id}
                                      >
                                        <div className="hierarchy-row chapter-row">
                                          <button
                                            className="expand-btn"
                                            onClick={() =>
                                              toggleExpanded(
                                                chapter.id,
                                                expandedChapters,
                                                setExpandedChapters
                                              )
                                            }
                                          >
                                            {chapterOpen ? "⌄" : "›"}
                                          </button>
                                          <div className="hierarchy-icon chapter-icon">
                                            ◫
                                          </div>
                                          <div className="hierarchy-info">
                                            <strong>{chapter.name}</strong>
                                            <span>
                                              {chapter.topics.length} topics ·{" "}
                                              {done} completed
                                            </span>
                                          </div>
                                          <div className="item-actions">
                                            <button
                                              onClick={() =>
                                                openEdit(
                                                  "chapter",
                                                  chapter.name,
                                                  subject.id,
                                                  paper.id,
                                                  undefined,
                                                  chapter.id
                                                )
                                              }
                                            >
                                              Edit
                                            </button>
                                            <button
                                              className="danger-text"
                                              onClick={() =>
                                                deleteItem(
                                                  "chapter",
                                                  subject.id,
                                                  paper.id,
                                                  undefined,
                                                  chapter.id
                                                )
                                              }
                                            >
                                              Delete
                                            </button>
                                            <button
                                              className="mini-add"
                                              onClick={() =>
                                                openAdd(
                                                  "topic",
                                                  subject.id,
                                                  paper.id,
                                                  chapter.id
                                                )
                                              }
                                            >
                                              + Topic
                                            </button>
                                          </div>
                                        </div>

                                        {chapterOpen && (
                                          <div className="topic-list">
                                            {chapter.topics
                                              .filter((topic) =>
                                                `${chapter.name} ${topic.name}`
                                                  .toLowerCase()
                                                  .includes(search.toLowerCase())
                                              )
                                              .map((topic) => (
                                                <div
                                                  className="topic-row"
                                                  key={topic.id}
                                                >
                                                  <label className="topic-check">
                                                    <input
                                                      type="checkbox"
                                                      checked={topic.studied}
                                                      onChange={(e) =>
                                                        updateTopic(
                                                          subject.id,
                                                          paper.id,
                                                          chapter.id,
                                                          topic.id,
                                                          {
                                                            studied:
                                                              e.target.checked,
                                                          }
                                                        )
                                                      }
                                                    />
                                                    <span
                                                      className={
                                                        topic.studied
                                                          ? "topic-done"
                                                          : ""
                                                      }
                                                    >
                                                      {topic.name}
                                                    </span>
                                                  </label>

                                                  <div className="topic-metrics">
                                                    <span title="Revisions">
                                                      ↻ {topic.revisions}
                                                    </span>
                                                    <span title="Questions solved">
                                                      ✎ {topic.questionsSolved}
                                                    </span>
                                                  </div>

                                                  <div className="item-actions topic-actions">
                                                    <button
                                                      onClick={() =>
                                                        updateTopic(
                                                          subject.id,
                                                          paper.id,
                                                          chapter.id,
                                                          topic.id,
                                                          {
                                                            revisions:
                                                              topic.revisions + 1,
                                                          }
                                                        )
                                                      }
                                                    >
                                                      + Revision
                                                    </button>
                                                    <button
                                                      onClick={() =>
                                                        updateTopic(
                                                          subject.id,
                                                          paper.id,
                                                          chapter.id,
                                                          topic.id,
                                                          {
                                                            questionsSolved:
                                                              topic.questionsSolved +
                                                              1,
                                                          }
                                                        )
                                                      }
                                                    >
                                                      + Question
                                                    </button>
                                                    <button
                                                      onClick={() =>
                                                        openEdit(
                                                          "topic",
                                                          topic.name,
                                                          subject.id,
                                                          paper.id,
                                                          chapter.id,
                                                          topic.id
                                                        )
                                                      }
                                                    >
                                                      Edit
                                                    </button>
                                                    <button
                                                      className="danger-text"
                                                      onClick={() =>
                                                        deleteItem(
                                                          "topic",
                                                          subject.id,
                                                          paper.id,
                                                          chapter.id,
                                                          topic.id
                                                        )
                                                      }
                                                    >
                                                      ×
                                                    </button>
                                                  </div>
                                                </div>
                                              ))}

                                            <button
                                              className="add-topic-line"
                                              onClick={() =>
                                                openAdd(
                                                  "topic",
                                                  subject.id,
                                                  paper.id,
                                                  chapter.id
                                                )
                                              }
                                            >
                                              + Add topic
                                            </button>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}

                                <button
                                  className="add-chapter-line"
                                  onClick={() =>
                                    openAdd("chapter", subject.id, paper.id)
                                  }
                                >
                                  + Add chapter to {paper.name}
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}

                    {subject.papers.length === 0 && (
                      <div className="empty-state">
                        <span>▤</span>
                        <strong>No papers added yet</strong>
                        <p>Create your first paper to organise this subject.</p>
                        <button
                          className="outline-btn"
                          onClick={() => openAdd("paper", subject.id)}
                        >
                          + Add first paper
                        </button>
                      </div>
                    )}
                  </section>
                );
              })}
            </>
          )}

          {activeTab === "Question Bank" && (
            <>
              <div className="section-heading curriculum-heading">
                <div>
                  <div className="eyebrow">PRACTICE TRACKER</div>
                  <h2>Question Bank</h2>
                  <p>Track questions practised under each topic.</p>
                </div>
              </div>

              <div className="stats-grid question-stats">
                <Stat label="QUESTIONS SOLVED" value={totalQuestions} icon="✎" />
                <Stat
                  label="TOPICS PRACTISED"
                  value={allTopics.filter((t) => t.questionsSolved > 0).length}
                  icon="▤"
                />
                <Stat label="TOTAL TOPICS" value={totalTopics} icon="◫" />
              </div>

              <div className="panel question-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Topic question tracker</h3>
                    <p>
                      Use the + and − controls to update your solved question
                      count.
                    </p>
                  </div>
                </div>

                <div className="filter-row question-filter">
                  <select
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                  >
                    <option value="all">All subjects</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <div className="search-box">
                    <span>⌕</span>
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search topics..."
                    />
                  </div>
                </div>

                {filteredTopics.map((topic) => {
                  const subject = subjects.find(
                    (s) => s.id === topic.subjectId
                  )!;
                  const paper = subject.papers.find(
                    (p) => p.name === topic.paperName
                  )!;
                  const chapter = paper.chapters.find(
                    (c) => c.name === topic.chapterName
                  )!;

                  return (
                    <div className="question-topic" key={topic.id}>
                      <div>
                        <strong>{topic.name}</strong>
                        <span>
                          {topic.subjectName} / {topic.paperName} /{" "}
                          {topic.chapterName}
                        </span>
                      </div>
                      <div className="question-counter">
                        <button
                          onClick={() =>
                            updateTopic(
                              topic.subjectId,
                              paper.id,
                              chapter.id,
                              topic.id,
                              {
                                questionsSolved: Math.max(
                                  0,
                                  topic.questionsSolved - 1
                                ),
                              }
                            )
                          }
                        >
                          −
                        </button>
                        <strong>{topic.questionsSolved}</strong>
                        <button
                          onClick={() =>
                            updateTopic(
                              topic.subjectId,
                              paper.id,
                              chapter.id,
                              topic.id,
                              {
                                questionsSolved: topic.questionsSolved + 1,
                              }
                            )
                          }
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}

                {filteredTopics.length === 0 && (
                  <div className="empty-state">
                    <strong>No topics found</strong>
                    <p>Add topics in the Curriculum section first.</p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      {modal && (
        <div className="modal-backdrop" onMouseDown={() => setModal(null)}>
          <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-top">
              <div>
                <div className="eyebrow">
                  {modal.editing ? "EDIT ITEM" : "CREATE NEW ITEM"}
                </div>
                <h2>
                  {modal.editing ? "Edit " : "Add "}
                  {modal.type}
                </h2>
              </div>
              <button className="close-btn" onClick={() => setModal(null)}>
                ×
              </button>
            </div>

            <label className="modal-label">
              {modal.type} name
              <input
                autoFocus
                value={modal.value}
                onChange={(e) =>
                  setModal({ ...modal, value: e.target.value })
                }
                placeholder={`Enter ${modal.type.toLowerCase()} name...`}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveModal();
                  if (e.key === "Escape") setModal(null);
                }}
              />
            </label>

            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setModal(null)}>
                Cancel
              </button>
              <button
                className="primary-btn"
                disabled={!modal.value.trim()}
                onClick={saveModal}
              >
                {modal.editing ? "Save changes" : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          font-family: Inter, ui-sans-serif, system-ui, -apple-system,
            BlinkMacSystemFont, "Segoe UI", sans-serif;
        }

        button,
        input,
        select {
          font: inherit;
        }

        button {
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
        }

        .academic-shell {
          --academic-bg: var(--bg, #202329);
          --academic-panel: var(--panel, #30343b);
          --academic-text: var(--text, #f5f5f5);
          --academic-muted: var(--muted, #a4aab2);
          --academic-accent: var(--accent, #713542);
          --academic-accent-soft: var(--accent2, #945a66);
          --academic-border: var(--border, #454a52);

          min-height: 100vh;
          display: flex;
          color: var(--academic-text);
          background: var(--academic-bg);
          width: 100%;
          overflow-x: clip;
        }

        .sidebar {
          width: 245px;
          min-width: 245px;
          min-height: 100vh;
          background: var(--academic-panel);
          border-right: 1px solid var(--academic-border);
          padding: 26px 17px;
          display: flex;
          flex-direction: column;
          position: relative;
          z-index: 20;
        }

        .sidebar-mobile-top {
          display: none;
        }

        .brand {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 0 5px 35px;
        }

        .brand-icon {
          height: 42px;
          width: 42px;
          border-radius: 13px;
          display: grid;
          place-items: center;
          background: var(--academic-accent);
          color: white;
          font-size: 23px;
          font-weight: 850;
          flex-shrink: 0;
        }

        .brand strong,
        .brand span,
        .sidebar-bottom strong,
        .sidebar-bottom span {
          display: block;
        }

        .brand strong {
          font-size: 16px;
          letter-spacing: 1.4px;
        }

        .brand span {
          color: var(--academic-muted);
          font-size: 9px;
          letter-spacing: 1.6px;
          margin-top: 4px;
        }

        .side-label {
          color: var(--academic-muted);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.5px;
          padding: 0 11px;
          margin-bottom: 12px;
        }

        .nav-item,
        .subject-nav {
          border: 0;
          color: var(--academic-muted);
          background: transparent;
          text-align: left;
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 11px;
          border-radius: 9px;
          margin-bottom: 4px;
          font-size: 12px;
          transition: background 0.2s, color 0.2s;
        }

        .nav-item:hover,
        .subject-nav:hover {
          background: color-mix(in srgb, var(--academic-accent) 14%, transparent);
          color: var(--academic-text);
        }

        .nav-item.active {
          background: var(--academic-accent);
          color: white;
        }

        .nav-icon {
          width: 18px;
          font-size: 17px;
          text-align: center;
        }

        .nav-dot {
          margin-left: auto;
          height: 6px;
          width: 6px;
          border-radius: 50%;
          background: white;
        }

        .subjects-label {
          margin-top: 31px;
        }

        .subject-nav {
          font-size: 11px;
          padding: 10px 11px;
        }

        .subject-nav.selected {
          background: color-mix(in srgb, var(--academic-accent) 16%, transparent);
          color: var(--academic-text);
        }

        .subject-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          flex-shrink: 0;
          background: var(--academic-accent-soft);
        }

        .add-subject-side {
          margin: 9px 10px;
          text-align: left;
          border: 0;
          background: transparent;
          color: var(--academic-muted);
          font-size: 11px;
          padding: 8px 0;
        }

        .add-subject-side:hover {
          color: var(--academic-text);
        }

        .sidebar-bottom {
          margin-top: auto;
          padding: 17px 5px 0;
          border-top: 1px solid var(--academic-border);
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .profile-avatar {
          height: 34px;
          width: 34px;
          border-radius: 50%;
          background: var(--academic-bg);
          color: var(--academic-text);
          display: grid;
          place-items: center;
          font-weight: 700;
        }

        .sidebar-bottom strong {
          font-size: 11px;
        }

        .sidebar-bottom span {
          font-size: 9px;
          color: var(--academic-muted);
          margin-top: 4px;
        }

        .sidebar-overlay {
          display: none;
        }

        .main-area {
          flex: 1;
          min-width: 0;
        }

        .topbar {
          padding: 26px 4.2%;
          border-bottom: 1px solid var(--academic-border);
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
        }

        .topbar-title {
          display: flex;
          align-items: center;
          gap: 13px;
          min-width: 0;
        }

        .mobile-menu-button {
          display: none;
          flex-shrink: 0;
          width: 42px;
          height: 42px;
          border: 1px solid var(--academic-border);
          border-radius: 10px;
          background: var(--academic-panel);
          align-items: center;
          justify-content: center;
          flex-direction: column;
          gap: 5px;
        }

        .mobile-menu-button span {
          width: 19px;
          height: 2px;
          background: var(--academic-text);
          border-radius: 5px;
        }

        .breadcrumb,
        .eyebrow {
          color: var(--academic-muted);
          font-size: 9px;
          letter-spacing: 1.6px;
          font-weight: 800;
        }

        .topbar h1 {
          font-size: 25px;
          margin: 7px 0 3px;
          letter-spacing: -0.8px;
        }

        .topbar p,
        .welcome-row p,
        .section-heading p,
        .panel-heading p {
          margin: 0;
          color: var(--academic-muted);
          font-size: 12px;
        }

        .top-actions {
          display: flex;
          align-items: center;
          gap: 18px;
        }

        .saved-indicator {
          color: var(--academic-muted);
          font-size: 10px;
          white-space: nowrap;
        }

        .saved-indicator span {
          display: inline-block;
          height: 7px;
          width: 7px;
          border-radius: 50%;
          background: #55b99b;
          margin-right: 5px;
        }

        .primary-btn {
          border: 1px solid var(--academic-accent-soft);
          background: var(--academic-accent);
          color: white;
          padding: 10px 16px;
          border-radius: 8px;
          font-size: 11px;
          font-weight: 700;
          transition: 0.2s;
        }

        .primary-btn:hover {
          filter: brightness(1.15);
          transform: translateY(-1px);
        }

        .primary-btn:disabled {
          opacity: 0.45;
          cursor: not-allowed;
          transform: none;
        }

        .content {
          max-width: 1450px;
          margin: auto;
          padding: 34px 4.2% 60px;
          min-width: 0;
        }

        .welcome-row {
          min-height: 190px;
          border: 1px solid var(--academic-border);
          border-radius: 15px;
          background: color-mix(in srgb, var(--academic-panel) 90%, var(--academic-accent) 10%);
          padding: 30px 34px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 25px;
        }

        .welcome-row h2 {
          font-size: clamp(20px, 2.4vw, 28px);
          letter-spacing: -0.8px;
          margin: 12px 0 9px;
        }

        .progress-ring {
          width: 116px;
          height: 116px;
          flex-shrink: 0;
          border-radius: 50%;
          background: conic-gradient(
            var(--academic-accent-soft) var(--progress, 0deg),
            var(--academic-border) 0deg
          );
          display: grid;
          place-items: center;
        }

        .progress-ring > div {
          width: 94px;
          height: 94px;
          border-radius: 50%;
          background: var(--academic-panel);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
        }

        .progress-ring strong {
          font-size: 24px;
        }

        .progress-ring span {
          font-size: 8px;
          color: var(--academic-muted);
          letter-spacing: 1px;
          margin-top: 4px;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
          margin: 20px 0;
        }

        .stat-card,
        .panel,
        .subject-card,
        .add-subject-card {
          border: 1px solid var(--academic-border);
          background: var(--academic-panel);
          border-radius: 12px;
        }

        .stat-card {
          padding: 19px;
          min-width: 0;
        }

        .stat-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .stat-label {
          color: var(--academic-muted);
          font-size: 9px;
          letter-spacing: 1px;
          font-weight: 700;
        }

        .stat-icon {
          color: var(--academic-accent-soft);
          font-size: 17px;
        }

        .stat-value {
          display: block;
          margin-top: 12px;
          font-size: 27px;
          font-weight: 750;
        }

        .panel {
          padding: 22px;
        }

        .panel-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-bottom: 18px;
        }

        .panel-heading h3 {
          font-size: 13px;
          margin: 0 0 5px;
        }

        .panel-heading > strong {
          font-size: 12px;
          color: var(--academic-accent-soft);
        }

        .progress-track {
          height: 7px;
          border-radius: 10px;
          overflow: hidden;
          background: var(--academic-border);
        }

        .progress-fill {
          height: 100%;
          border-radius: inherit;
          background: var(--academic-accent-soft);
          transition: width 0.3s;
        }

        .progress-track.small {
          height: 5px;
        }

        .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin: 34px 0 16px;
        }

        .section-heading h3 {
          font-size: 15px;
          margin: 0 0 6px;
        }

        .text-btn {
          border: 0;
          background: transparent;
          color: var(--academic-accent-soft);
          font-size: 11px;
        }

        .subject-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 14px;
        }

        .subject-card,
        .add-subject-card {
          min-width: 0;
          padding: 19px;
          color: var(--academic-text);
          text-align: left;
          transition: 0.2s;
        }

        .subject-card:hover,
        .add-subject-card:hover {
          border-color: var(--academic-accent-soft);
          transform: translateY(-2px);
        }

        .subject-card-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .subject-symbol {
          width: 37px;
          height: 37px;
          display: grid;
          place-items: center;
          border-radius: 10px;
          font-size: 17px;
        }

        .card-arrow {
          color: var(--academic-muted);
        }

        .subject-card h3 {
          font-size: 14px;
          margin: 18px 0 5px;
        }

        .subject-card p {
          font-size: 10px;
          color: var(--academic-muted);
          margin: 0 0 20px;
        }

        .subject-progress-label {
          display: flex;
          justify-content: space-between;
          font-size: 9px;
          color: var(--academic-muted);
          margin-bottom: 8px;
        }

        .subject-progress-label strong {
          color: var(--academic-accent-soft);
        }

        .add-subject-card {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 175px;
          border-style: dashed;
          color: var(--academic-muted);
          text-align: center;
        }

        .add-subject-card > span {
          font-size: 24px;
          color: var(--academic-accent-soft);
          margin-bottom: 8px;
        }

        .add-subject-card strong {
          font-size: 12px;
        }

        .add-subject-card small {
          font-size: 10px;
          margin-top: 5px;
          color: var(--academic-muted);
        }

        .curriculum-heading {
          margin-top: 0;
        }

        .curriculum-heading h2 {
          margin: 9px 0 6px;
          font-size: 23px;
        }

        .filter-row {
          display: flex;
          gap: 12px;
          margin: 20px 0;
          min-width: 0;
        }

        .filter-row select,
        .search-box {
          border: 1px solid var(--academic-border);
          border-radius: 8px;
          background: var(--academic-panel);
          color: var(--academic-text);
          min-height: 39px;
        }

        .filter-row select {
          padding: 0 12px;
          min-width: 160px;
          font-size: 11px;
        }

        .search-box {
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 0 12px;
          flex: 1;
          min-width: 0;
        }

        .search-box span {
          color: var(--academic-muted);
          font-size: 18px;
        }

        .search-box input {
          border: 0;
          outline: 0;
          background: transparent;
          color: var(--academic-text);
          width: 100%;
          min-width: 0;
          font-size: 11px;
        }

        .search-box input::placeholder,
        .modal-label input::placeholder {
          color: var(--academic-muted);
        }

        .subject-section {
          margin: 18px 0;
          border: 1px solid var(--academic-border);
          border-radius: 12px;
          background: var(--academic-panel);
          padding: 18px;
          min-width: 0;
        }

        .subject-section-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          padding: 2px 2px 15px;
          flex-wrap: wrap;
        }

        .subject-title-wrap {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
        }

        .large-subject-dot {
          width: 11px;
          height: 34px;
          border-radius: 5px;
          flex-shrink: 0;
        }

        .subject-title-wrap h3 {
          font-size: 15px;
          margin: 0 0 5px;
        }

        .subject-title-wrap p {
          font-size: 10px;
          color: var(--academic-muted);
          margin: 0;
        }

        .item-actions {
          display: flex;
          align-items: center;
          gap: 11px;
          flex-wrap: wrap;
        }

        .item-actions button {
          border: 0;
          padding: 7px 2px;
          background: transparent;
          color: var(--academic-muted);
          font-size: 10px;
          min-height: 30px;
        }

        .item-actions button:hover {
          color: var(--academic-text);
        }

        .item-actions .danger-text {
          color: #c67b85;
        }

        .outline-btn,
        .mini-add {
          border: 1px solid var(--academic-border) !important;
          padding: 8px 11px !important;
          border-radius: 7px;
          color: var(--academic-accent-soft) !important;
          background: var(--academic-bg) !important;
        }

        .paper-card {
          border: 1px solid var(--academic-border);
          border-radius: 9px;
          margin-top: 9px;
          background: var(--academic-bg);
          overflow: hidden;
          min-width: 0;
        }

        .hierarchy-row {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px;
          min-width: 0;
        }

        .paper-row,
        .chapter-row {
          background: color-mix(in srgb, var(--academic-panel) 85%, var(--academic-bg));
        }

        .expand-btn {
          width: 32px;
          height: 32px;
          flex-shrink: 0;
          border: 1px solid var(--academic-border);
          background: var(--academic-bg);
          color: var(--academic-text);
          border-radius: 6px;
          font-size: 17px;
          line-height: 1;
        }

        .hierarchy-icon {
          width: 29px;
          height: 29px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border-radius: 7px;
          font-size: 14px;
        }

        .paper-icon {
          color: var(--academic-accent-soft);
          background: color-mix(in srgb, var(--academic-accent) 18%, transparent);
        }

        .chapter-icon {
          color: #428d9c;
          background: color-mix(in srgb, #428d9c 15%, transparent);
        }

        .hierarchy-info {
          flex: 1;
          min-width: 0;
        }

        .hierarchy-info strong,
        .hierarchy-info span {
          display: block;
        }

        .hierarchy-info strong {
          font-size: 11px;
          overflow-wrap: anywhere;
        }

        .hierarchy-info span {
          font-size: 9px;
          color: var(--academic-muted);
          margin-top: 4px;
        }

        .chapter-list {
          padding: 0 12px 12px 24px;
        }

        .chapter-card {
          border: 1px solid var(--academic-border);
          border-radius: 8px;
          margin-top: 8px;
          overflow: hidden;
          min-width: 0;
        }

        .topic-list {
          border-top: 1px solid var(--academic-border);
          padding: 5px 12px 10px 17px;
          min-width: 0;
        }

        .topic-row {
          min-height: 43px;
          display: flex;
          align-items: center;
          gap: 12px;
          border-bottom: 1px solid var(--academic-border);
          padding: 7px 2px;
          min-width: 0;
        }

        .topic-check {
          display: flex;
          align-items: center;
          gap: 9px;
          flex: 1;
          min-width: 100px;
          color: var(--academic-text);
          font-size: 10px;
          cursor: pointer;
        }

        .topic-check input {
          accent-color: var(--academic-accent-soft);
          width: 18px;
          height: 18px;
          flex-shrink: 0;
        }

        .topic-done {
          color: var(--academic-muted);
          text-decoration: line-through;
        }

        .topic-metrics {
          display: flex;
          gap: 10px;
          color: var(--academic-muted);
          font-size: 9px;
          white-space: nowrap;
        }

        .topic-actions {
          gap: 8px;
        }

        .topic-actions button {
          font-size: 9px;
        }

        .add-topic-line,
        .add-chapter-line {
          border: 0;
          background: transparent;
          color: var(--academic-accent-soft);
          padding: 10px 2px 3px;
          font-size: 10px;
          min-height: 38px;
        }

        .add-chapter-line {
          margin-left: 35px;
        }

        .empty-state {
          padding: 28px 15px;
          text-align: center;
          color: var(--academic-muted);
        }

        .empty-state > span {
          display: block;
          font-size: 24px;
          color: var(--academic-accent-soft);
          margin-bottom: 8px;
        }

        .empty-state strong {
          color: var(--academic-text);
          font-size: 12px;
        }

        .empty-state p {
          font-size: 10px;
          margin: 7px 0 13px;
        }

        .question-stats {
          margin-top: 20px;
        }

        .question-panel {
          margin-top: 20px;
        }

        .question-filter {
          margin-top: 0;
        }

        .question-topic {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          padding: 13px 2px;
          border-top: 1px solid var(--academic-border);
        }

        .question-topic > div:first-child {
          min-width: 0;
        }

        .question-topic strong,
        .question-topic span {
          display: block;
        }

        .question-topic strong {
          font-size: 11px;
          margin-bottom: 5px;
        }

        .question-topic span {
          color: var(--academic-muted);
          font-size: 9px;
          overflow-wrap: anywhere;
        }

        .question-counter {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-shrink: 0;
        }

        .question-counter button {
          border: 1px solid var(--academic-border);
          background: var(--academic-bg);
          color: var(--academic-accent-soft);
          width: 34px;
          height: 34px;
          border-radius: 7px;
          font-size: 16px;
        }

        .question-counter strong {
          font-size: 13px;
          min-width: 20px;
          text-align: center;
          margin: 0;
        }

        .modal-backdrop {
          position: fixed;
          inset: 0;
          background: #0009;
          backdrop-filter: blur(5px);
          display: grid;
          place-items: center;
          padding: 20px;
          z-index: 100;
        }

        .modal {
          width: min(440px, 100%);
          border: 1px solid var(--academic-border);
          border-radius: 14px;
          padding: 24px;
          background: var(--academic-panel);
          color: var(--academic-text);
          box-shadow: 0 25px 90px #0008;
        }

        .modal-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 24px;
        }

        .modal-top h2 {
          margin: 8px 0 0;
          text-transform: capitalize;
          font-size: 21px;
        }

        .close-btn {
          border: 0;
          background: transparent;
          color: var(--academic-muted);
          font-size: 25px;
          min-width: 36px;
          min-height: 36px;
        }

        .modal-label {
          display: block;
          color: var(--academic-muted);
          font-size: 11px;
        }

        .modal-label input {
          display: block;
          width: 100%;
          margin-top: 9px;
          border: 1px solid var(--academic-border);
          background: var(--academic-bg);
          border-radius: 8px;
          color: var(--academic-text);
          padding: 12px;
          outline: none;
          font-size: 12px;
        }

        .modal-label input:focus {
          border-color: var(--academic-accent-soft);
        }

        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 22px;
        }

        .cancel-btn {
          border: 1px solid var(--academic-border);
          border-radius: 8px;
          padding: 10px 14px;
          background: transparent;
          color: var(--academic-text);
          font-size: 11px;
        }

        @media (max-width: 950px) and (min-width: 651px) {
          .sidebar {
            width: 205px;
            min-width: 205px;
          }

          .stats-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .subject-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .topic-row {
            flex-wrap: wrap;
          }

          .topic-check {
            flex-basis: 100%;
          }
        }

        @media (max-width: 650px) {
          .academic-shell {
            display: block;
            width: 100%;
            min-height: 100vh;
          }

          /* Real mobile drawer */
          .sidebar {
            position: fixed;
            top: 0;
            left: 0;
            bottom: 0;
            width: min(310px, 86vw);
            min-width: 0;
            height: 100dvh;
            min-height: 100dvh;
            padding: 18px 17px 20px;
            border-right: 1px solid var(--academic-border);
            border-bottom: 0;
            overflow-y: auto;
            overscroll-behavior: contain;
            transform: translateX(-105%);
            transition: transform 0.28s ease;
            z-index: 202;
            box-shadow: 15px 0 45px #0005;
            display: flex;
            flex-direction: column;
            visibility: hidden;
            pointer-events: none;
          }

          .sidebar.sidebar-open {
            transform: translateX(0);
            visibility: visible;
            pointer-events: auto;
          }

          .sidebar-mobile-top {
            display: flex;
            justify-content: space-between;
            align-items: center;
            color: var(--academic-muted);
            font-size: 10px;
            font-weight: 800;
            letter-spacing: 1.5px;
            margin-bottom: 17px;
          }

          .sidebar-close {
            width: 38px;
            height: 38px;
            border: 1px solid var(--academic-border);
            border-radius: 9px;
            background: var(--academic-bg);
            color: var(--academic-text);
            font-size: 25px;
            display: grid;
            place-items: center;
          }

          .brand {
            padding: 0 5px 25px;
          }

          .side-label {
            display: block;
          }

          .subjects-label {
            margin-top: 25px;
          }

          .nav-item {
            display: flex;
            width: 100%;
            margin: 0 0 5px;
            padding: 14px 12px;
            min-height: 46px;
          }

          .subject-nav {
            display: flex;
            width: 100%;
            padding: 13px 12px;
            min-height: 43px;
            margin-bottom: 4px;
            font-size: 12px;
          }

          .add-subject-side {
            display: block;
            width: 100%;
            margin: 8px 0;
            padding: 12px;
            text-align: left;
            font-size: 12px;
          }

          .sidebar-bottom {
            display: flex;
            margin-top: auto;
            padding-top: 18px;
          }

          .sidebar-overlay {
            display: block;
            position: fixed;
            inset: 0;
            width: 100%;
            height: 100%;
            padding: 0;
            border: 0;
            border-radius: 0;
            background: rgba(0, 0, 0, 0.62);
            z-index: 201;
            cursor: default;
            animation: overlayFade 0.2s ease;
          }

          @keyframes overlayFade {
            from { opacity: 0; }
            to { opacity: 1; }
          }

          .topbar {
            padding: 17px 15px;
            align-items: center;
            gap: 10px;
          }

          .topbar-title {
            gap: 11px;
          }

          .mobile-menu-button {
            display: flex;
          }

          .topbar h1 {
            font-size: 19px;
          }

          .topbar p {
            font-size: 10px;
          }

          .breadcrumb {
            font-size: 8px;
          }

          .top-actions {
            flex-direction: column;
            align-items: flex-end;
            gap: 8px;
          }

          .saved-indicator {
            font-size: 9px;
          }

          .primary-btn {
            padding: 10px 12px;
            font-size: 10px;
            white-space: nowrap;
          }

          .content {
            padding: 20px 14px 45px;
            width: 100%;
          }

          .welcome-row {
            padding: 22px 17px;
            min-height: 150px;
            gap: 12px;
          }

          .welcome-row h2 {
            font-size: 19px;
          }

          .welcome-row p {
            font-size: 10px;
            line-height: 1.6;
          }

          .progress-ring {
            width: 82px;
            height: 82px;
          }

          .progress-ring > div {
            width: 66px;
            height: 66px;
          }

          .progress-ring strong {
            font-size: 18px;
          }

          .progress-ring span {
            font-size: 6px;
          }

          .stats-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 9px;
          }

          .stat-card {
            padding: 14px;
          }

          .stat-label {
            font-size: 8px;
          }

          .stat-value {
            font-size: 23px;
          }

          .subject-grid {
            grid-template-columns: 1fr;
          }

          .section-heading {
            align-items: flex-start;
          }

          .filter-row {
            flex-direction: column;
          }

          .filter-row select {
            min-height: 43px;
            width: 100%;
          }

          .search-box {
            min-height: 43px;
            width: 100%;
          }

          .subject-section {
            padding: 11px;
          }

          .subject-section-head {
            align-items: flex-start;
          }

          .hierarchy-row {
            flex-wrap: wrap;
            gap: 8px;
          }

          .hierarchy-info {
            flex: 1;
          }

          .hierarchy-row > .item-actions {
            width: 100%;
            padding-left: 34px;
          }

          .chapter-list {
            padding-left: 8px;
            padding-right: 8px;
          }

          .topic-row {
            flex-wrap: wrap;
            gap: 8px;
            padding: 10px 2px;
          }

          .topic-check {
            flex-basis: 100%;
            min-height: 30px;
            font-size: 12px;
          }

          .topic-metrics {
            margin-left: 25px;
            font-size: 10px;
          }

          .topic-actions {
            margin-left: auto;
            gap: 10px;
          }

          .topic-actions button {
            font-size: 10px;
            min-height: 34px;
          }

          .question-topic {
            align-items: flex-start;
          }

          .panel {
            padding: 16px;
          }
        }

        @media (max-width: 390px) {
          .topbar {
            padding: 14px 11px;
            gap: 7px;
          }

          .topbar-title {
            gap: 8px;
          }

          .mobile-menu-button {
            width: 38px;
            height: 38px;
          }

          .topbar h1 {
            font-size: 17px;
          }

          .topbar p {
            font-size: 9px;
          }

          .top-actions {
            gap: 7px;
          }

          .saved-indicator {
            font-size: 8px;
          }

          .top-actions .primary-btn {
            padding: 9px 8px;
            font-size: 9px;
          }

          .welcome-row {
            gap: 8px;
            padding: 16px;
          }

          .welcome-row h2 {
            font-size: 17px;
          }

          .progress-ring {
            width: 70px;
            height: 70px;
          }

          .progress-ring > div {
            width: 56px;
            height: 56px;
          }

          .section-heading {
            gap: 8px;
          }

          .section-heading h3 {
            font-size: 13px;
          }

          .text-btn {
            font-size: 10px;
            white-space: nowrap;
          }

          .question-topic {
            flex-wrap: wrap;
          }

          .question-counter {
            margin-left: auto;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .sidebar,
          .sidebar-overlay {
            transition: none;
            animation: none;
          }
        }
      `}</style>
    </main>
  );
}

function Stat({
  label,
  value,
  icon,
  accent,
}: {
  label: string;
  value: number;
  icon: string;
  accent?: string;
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        <span
          className="stat-icon"
          style={{ color: accent || "var(--accent2, #945A66)" }}
        >
          {icon}
        </span>
      </div>
      <strong className="stat-value">{value}</strong>
    </div>
  );
}
