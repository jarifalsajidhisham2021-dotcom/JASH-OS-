
"use client";

import { useEffect, useMemo, useState } from "react";

type Topic = {
  id: string;
  title: string;
  studied: boolean;
  revised: boolean;
};

type Chapter = {
  id: string;
  title: string;
  topics: Topic[];
};

type Subject = {
  id: string;
  title: string;
  chapters: Chapter[];
};

type Exam = {
  id: string;
  title: string;
  type: string;
  date: string;
  subjects: Subject[];
};

const STORAGE_KEY = "jash-examinations-v1";

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function localDate() {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
}

function askTitle(label: string) {
  const value = window.prompt(`Enter ${label}:`);
  return value?.trim() || "";
}

export default function ExaminationsPage() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [expandedExam, setExpandedExam] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState("Professional Examination");
  const [newDate, setNewDate] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setExams(JSON.parse(saved));
    } catch {
      console.error("Could not load examination data.");
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(exams));
    }
  }, [exams, loaded]);

  const totals = useMemo(() => {
    const topics = exams.flatMap((exam) =>
      exam.subjects.flatMap((subject) =>
        subject.chapters.flatMap((chapter) => chapter.topics)
      )
    );

    return {
      exams: exams.length,
      topics: topics.length,
      studied: topics.filter((topic) => topic.studied).length,
      revised: topics.filter((topic) => topic.revised).length,
    };
  }, [exams]);

  function addExam() {
    if (!newTitle.trim() || !newDate) return;

    const exam: Exam = {
      id: makeId(),
      title: newTitle.trim(),
      type: newType,
      date: newDate,
      subjects: [],
    };

    setExams((current) => [...current, exam]);
    setExpandedExam(exam.id);
    setNewTitle("");
    setNewDate("");
  }

  function editExam(exam: Exam) {
    const title = askTitle("exam name");
    if (!title) return;

    setExams((current) =>
      current.map((item) =>
        item.id === exam.id ? { ...item, title } : item
      )
    );
  }

  function deleteExam(id: string) {
    if (!window.confirm("Delete this exam and all its syllabus data?")) return;
    setExams((current) => current.filter((exam) => exam.id !== id));
  }

  function addSubject(examId: string) {
    const title = askTitle("subject name");
    if (!title) return;

    const subject: Subject = {
      id: makeId(),
      title,
      chapters: [],
    };

    setExams((current) =>
      current.map((exam) =>
        exam.id === examId
          ? { ...exam, subjects: [...exam.subjects, subject] }
          : exam
      )
    );
  }

  function addChapter(examId: string, subjectId: string) {
    const title = askTitle("chapter name");
    if (!title) return;

    const chapter: Chapter = {
      id: makeId(),
      title,
      topics: [],
    };

    setExams((current) =>
      current.map((exam) =>
        exam.id !== examId
          ? exam
          : {
              ...exam,
              subjects: exam.subjects.map((subject) =>
                subject.id === subjectId
                  ? { ...subject, chapters: [...subject.chapters, chapter] }
                  : subject
              ),
            }
      )
    );
  }

  function addTopic(
    examId: string,
    subjectId: string,
    chapterId: string
  ) {
    const title = askTitle("topic name");
    if (!title) return;

    const topic: Topic = {
      id: makeId(),
      title,
      studied: false,
      revised: false,
    };

    setExams((current) =>
      current.map((exam) =>
        exam.id !== examId
          ? exam
          : {
              ...exam,
              subjects: exam.subjects.map((subject) =>
                subject.id !== subjectId
                  ? subject
                  : {
                      ...subject,
                      chapters: subject.chapters.map((chapter) =>
                        chapter.id === chapterId
                          ? { ...chapter, topics: [...chapter.topics, topic] }
                          : chapter
                      ),
                    }
              ),
            }
      )
    );
  }

  function renameItem(
    examId: string,
    subjectId: string,
    chapterId?: string,
    topicId?: string
  ) {
    const label = topicId
      ? "topic name"
      : chapterId
      ? "chapter name"
      : "subject name";

    const title = askTitle(label);
    if (!title) return;

    setExams((current) =>
      current.map((exam) => {
        if (exam.id !== examId) return exam;

        return {
          ...exam,
          subjects: exam.subjects.map((subject) => {
            if (subject.id !== subjectId) return subject;
            if (!chapterId) return { ...subject, title };

            return {
              ...subject,
              chapters: subject.chapters.map((chapter) => {
                if (chapter.id !== chapterId) return chapter;
                if (!topicId) return { ...chapter, title };

                return {
                  ...chapter,
                  topics: chapter.topics.map((topic) =>
                    topic.id === topicId ? { ...topic, title } : topic
                  ),
                };
              }),
            };
          }),
        };
      })
    );
  }

  function deleteSubject(examId: string, subjectId: string) {
    if (!window.confirm("Delete this subject and its chapters?")) return;

    setExams((current) =>
      current.map((exam) =>
        exam.id === examId
          ? {
              ...exam,
              subjects: exam.subjects.filter(
                (subject) => subject.id !== subjectId
              ),
            }
          : exam
      )
    );
  }

  function deleteChapter(examId: string, subjectId: string, chapterId: string) {
    if (!window.confirm("Delete this chapter and its topics?")) return;

    setExams((current) =>
      current.map((exam) =>
        exam.id !== examId
          ? exam
          : {
              ...exam,
              subjects: exam.subjects.map((subject) =>
                subject.id === subjectId
                  ? {
                      ...subject,
                      chapters: subject.chapters.filter(
                        (chapter) => chapter.id !== chapterId
                      ),
                    }
                  : subject
              ),
            }
      )
    );
  }

  function deleteTopic(
    examId: string,
    subjectId: string,
    chapterId: string,
    topicId: string
  ) {
    setExams((current) =>
      current.map((exam) =>
        exam.id !== examId
          ? exam
          : {
              ...exam,
              subjects: exam.subjects.map((subject) =>
                subject.id !== subjectId
                  ? subject
                  : {
                      ...subject,
                      chapters: subject.chapters.map((chapter) =>
                        chapter.id === chapterId
                          ? {
                              ...chapter,
                              topics: chapter.topics.filter(
                                (topic) => topic.id !== topicId
                              ),
                            }
                          : chapter
                      ),
                    }
              ),
            }
      )
    );
  }

  function toggleTopic(
    examId: string,
    subjectId: string,
    chapterId: string,
    topicId: string,
    field: "studied" | "revised",
    value: boolean
  ) {
    setExams((current) =>
      current.map((exam) =>
        exam.id !== examId
          ? exam
          : {
              ...exam,
              subjects: exam.subjects.map((subject) =>
                subject.id !== subjectId
                  ? subject
                  : {
                      ...subject,
                      chapters: subject.chapters.map((chapter) =>
                        chapter.id !== chapterId
                          ? chapter
                          : {
                              ...chapter,
                              topics: chapter.topics.map((topic) =>
                                topic.id === topicId
                                  ? { ...topic, [field]: value }
                                  : topic
                              ),
                            }
                      ),
                    },
              ),
            }
      )
    );
  }

  function examStats(exam: Exam) {
    const topics = exam.subjects.flatMap((subject) =>
      subject.chapters.flatMap((chapter) => chapter.topics)
    );

    const studied = topics.filter((topic) => topic.studied).length;
    const revised = topics.filter((topic) => topic.revised).length;

    const days = Math.ceil(
      (new Date(`${exam.date}T00:00:00`).getTime() -
        new Date(`${localDate()}T00:00:00`).getTime()) /
        86400000
    );

    return {
      total: topics.length,
      studied,
      revised,
      studyPercent: topics.length
        ? Math.round((studied / topics.length) * 100)
        : 0,
      revisionPercent: topics.length
        ? Math.round((revised / topics.length) * 100)
        : 0,
      days,
    };
  }

  if (!loaded) {
    return (
      <main className="exam-page">
        <div className="exam-wrap">Loading Examinations...</div>
      </main>
    );
  }

  return (
    <main className="exam-page">
      <style jsx global>{`
        .exam-page,
        .exam-page * {
          box-sizing: border-box;
        }

        .exam-page {
          min-height: 100vh;
          padding: 34px;
          color: var(--text);
          background: var(--bg);
          font-family: Arial, sans-serif;
          transition: background 0.2s ease, color 0.2s ease;
        }

        .exam-wrap {
          max-width: 1120px;
          margin: 0 auto;
        }

        .exam-eyebrow {
          color: var(--accent2);
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2.5px;
          text-transform: uppercase;
        }

        .exam-heading {
          margin: 9px 0 8px;
          font-size: clamp(28px, 4vw, 38px);
          letter-spacing: -1.4px;
          font-weight: 800;
          color: var(--text);
        }

        .exam-subtitle {
          color: var(--muted);
          margin: 0;
          line-height: 1.6;
        }

        .exam-stats {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 13px;
          margin: 28px 0;
        }

        .exam-stat {
          padding: 18px;
          border: 1px solid var(--border);
          background: var(--panel);
          border-radius: 15px;
          color: var(--text);
        }

        .exam-stat strong {
          display: block;
          font-size: 27px;
          margin-bottom: 5px;
          color: var(--text);
        }

        .exam-stat span {
          color: var(--muted);
          font-size: 12px;
        }

        .exam-panel {
          padding: 22px;
          background: var(--panel);
          border: 1px solid var(--border);
          border-radius: 18px;
          margin-bottom: 20px;
          color: var(--text);
        }

        .exam-panel h2 {
          margin: 0 0 16px;
          font-size: 17px;
          color: var(--text);
        }

        .exam-form {
          display: grid;
          grid-template-columns: 1.5fr 1fr 1fr auto;
          gap: 10px;
        }

        .exam-input,
        .exam-select {
          width: 100%;
          min-width: 0;
          padding: 12px 13px;
          color: var(--text);
          background: var(--bg);
          border: 1px solid var(--border);
          border-radius: 10px;
          outline: none;
          font-size: 13px;
          font-family: inherit;
          color-scheme: dark;
        }

        .exam-input:focus,
        .exam-select:focus {
          border-color: var(--accent2);
          box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent) 18%, transparent);
        }

        .exam-select option {
          background: var(--panel);
          color: var(--text);
        }

        .exam-button {
          border: 1px solid var(--accent);
          border-radius: 10px;
          padding: 11px 16px;
          color: white;
          background: var(--accent);
          font-weight: 700;
          cursor: pointer;
          transition: 0.2s;
          font-size: 12px;
        }

        .exam-button:hover {
          filter: brightness(1.12);
          transform: translateY(-1px);
        }

        .exam-button.secondary {
          color: var(--text);
          background: var(--bg);
          border: 1px solid var(--border);
        }

        .exam-button.secondary:hover {
          border-color: var(--accent2);
          background: var(--panel);
        }

        .exam-button.danger {
          color: #e58c91;
          background: transparent;
          border-color: transparent;
          padding: 5px 8px;
        }

        .exam-button.danger:hover {
          background: color-mix(in srgb, #e05858 12%, transparent);
        }

        .exam-list {
          display: grid;
          gap: 15px;
        }

        .exam-card {
          overflow: hidden;
          background: var(--panel);
          border: 1px solid var(--border);
          border-radius: 17px;
          color: var(--text);
        }

        .exam-card-head {
          padding: 20px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          cursor: pointer;
        }

        .exam-card-head:hover {
          background: color-mix(in srgb, var(--accent) 8%, var(--panel));
        }

        .exam-card-title {
          font-weight: 750;
          font-size: 17px;
          margin-bottom: 7px;
          color: var(--text);
        }

        .exam-meta {
          color: var(--muted);
          font-size: 12px;
        }

        .exam-countdown {
          min-width: 94px;
          text-align: center;
          padding: 10px;
          border-radius: 12px;
          background: var(--bg);
          border: 1px solid var(--border);
        }

        .exam-countdown strong {
          display: block;
          font-size: 23px;
          color: var(--accent2);
        }

        .exam-countdown span {
          color: var(--muted);
          font-size: 10px;
        }

        .exam-progress {
          height: 5px;
          background: var(--border);
          margin: 0 20px 18px;
          border-radius: 20px;
          overflow: hidden;
        }

        .exam-progress > div {
          height: 100%;
          background: var(--accent);
          border-radius: 20px;
          transition: width 0.3s ease;
        }

        .exam-details {
          padding: 0 20px 22px;
          border-top: 1px solid var(--border);
        }

        .exam-detail-actions {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          padding: 17px 0;
        }

        .exam-subject {
          margin-top: 13px;
          border: 1px solid var(--border);
          border-radius: 13px;
          overflow: hidden;
          background: var(--panel);
        }

        .exam-subject-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          padding: 13px 14px;
          background: color-mix(in srgb, var(--accent) 10%, var(--panel));
        }

        .exam-subject-name {
          font-weight: 700;
          font-size: 14px;
          color: var(--text);
        }

        .exam-chapter {
          margin: 10px 12px;
          border: 1px solid var(--border);
          border-radius: 10px;
          overflow: hidden;
          background: var(--bg);
        }

        .exam-chapter-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          padding: 11px 12px;
          background: color-mix(in srgb, var(--accent) 6%, var(--panel));
          color: var(--text);
          font-size: 13px;
          font-weight: 650;
        }

        .exam-topic {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 11px 13px;
          border-top: 1px solid var(--border);
          font-size: 12px;
          color: var(--text);
        }

        .exam-topic-name {
          color: var(--text);
          flex: 1;
        }

        .exam-checks {
          display: flex;
          gap: 14px;
          flex-wrap: wrap;
        }

        .exam-check {
          display: flex;
          align-items: center;
          gap: 5px;
          color: var(--muted);
          font-size: 11px;
          white-space: nowrap;
          cursor: pointer;
        }

        .exam-check input {
          accent-color: var(--accent);
          cursor: pointer;
        }

        .exam-empty {
          text-align: center;
          padding: 35px 15px;
          color: var(--muted);
          border: 1px dashed var(--border);
          border-radius: 14px;
          background: var(--panel);
        }

        .exam-muted {
          color: var(--muted);
          font-size: 12px;
        }

        .exam-small-actions {
          display: flex;
          align-items: center;
          gap: 4px;
          flex-wrap: wrap;
        }

        @media (max-width: 760px) {
          .exam-page {
            padding: 20px 14px;
          }

          .exam-stats {
            grid-template-columns: repeat(2, 1fr);
          }

          .exam-form {
            grid-template-columns: 1fr 1fr;
          }

          .exam-form input:first-child {
            grid-column: 1 / -1;
          }

          .exam-form button {
            grid-column: 1 / -1;
          }

          .exam-card-head {
            padding: 15px;
          }

          .exam-details {
            padding: 0 12px 16px;
          }

          .exam-topic {
            align-items: flex-start;
            flex-direction: column;
          }

          .exam-countdown {
            min-width: 75px;
          }

          .exam-subject-head,
          .exam-chapter-head {
            align-items: flex-start;
            flex-direction: column;
          }
        }
      `}</style>

      <div className="exam-wrap">
        <div className="exam-eyebrow">JASH OS · ACADEMIC MANAGEMENT</div>

        <h1 className="exam-heading">Examinations</h1>

        <p className="exam-subtitle">
          Plan your syllabus, track preparation, and stay ahead of every exam.
        </p>

        <section className="exam-stats">
          <div className="exam-stat">
            <strong>{totals.exams}</strong>
            <span>Total examinations</span>
          </div>

          <div className="exam-stat">
            <strong>{totals.topics}</strong>
            <span>Total syllabus topics</span>
          </div>

          <div className="exam-stat">
            <strong>{totals.studied}</strong>
            <span>Topics studied</span>
          </div>

          <div className="exam-stat">
            <strong>{totals.revised}</strong>
            <span>Topics revised</span>
          </div>
        </section>

        <section className="exam-panel">
          <h2>＋ Create an examination</h2>

          <div className="exam-form">
            <input
              className="exam-input"
              placeholder="Examination name"
              value={newTitle}
              onChange={(event) => setNewTitle(event.target.value)}
            />

            <select
              className="exam-select"
              value={newType}
              onChange={(event) => setNewType(event.target.value)}
            >
              <option>Professional Examination</option>
              <option>Term Examination</option>
              <option>Card Final</option>
              <option>Model Test</option>
              <option>Viva / Practical</option>
              <option>Other</option>
            </select>

            <input
              className="exam-input"
              type="date"
              min={localDate()}
              value={newDate}
              onChange={(event) => setNewDate(event.target.value)}
            />

            <button className="exam-button" onClick={addExam}>
              + Add exam
            </button>
          </div>
        </section>

        <div className="exam-list">
          {exams.length === 0 ? (
            <div className="exam-empty">
              <div style={{ fontSize: 30, marginBottom: 10 }}>▤</div>

              <strong>No examinations added yet</strong>

              <p className="exam-muted">
                Create your first exam above to start organizing its syllabus.
              </p>
            </div>
          ) : (
            exams.map((exam) => {
              const stats = examStats(exam);
              const isOpen = expandedExam === exam.id;

              return (
                <section className="exam-card" key={exam.id}>
                  <div
                    className="exam-card-head"
                    onClick={() =>
                      setExpandedExam(isOpen ? null : exam.id)
                    }
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="exam-card-title">{exam.title}</div>

                      <div className="exam-meta">
                        {exam.type} · {exam.date} · {stats.total} topics
                      </div>

                      <div className="exam-meta" style={{ marginTop: 7 }}>
                        Studied {stats.studyPercent}% · Revised{" "}
                        {stats.revisionPercent}%
                      </div>
                    </div>

                    <div className="exam-countdown">
                      <strong>
                        {stats.days < 0
                          ? "—"
                          : stats.days === 0
                          ? "TODAY"
                          : stats.days}
                      </strong>

                      <span>
                        {stats.days < 0
                          ? "Past exam"
                          : stats.days === 0
                          ? "Exam day"
                          : "DAYS LEFT"}
                      </span>
                    </div>

                    <span
                      style={{
                        color: "var(--accent2)",
                        fontSize: 20,
                      }}
                    >
                      {isOpen ? "−" : "+"}
                    </span>
                  </div>

                  <div className="exam-progress">
                    <div style={{ width: `${stats.studyPercent}%` }} />
                  </div>

                  {isOpen && (
                    <div className="exam-details">
                      <div className="exam-detail-actions">
                        <button
                          className="exam-button"
                          onClick={() => addSubject(exam.id)}
                        >
                          + Add subject
                        </button>

                        <button
                          className="exam-button secondary"
                          onClick={() => editExam(exam)}
                        >
                          Edit exam name
                        </button>

                        <button
                          className="exam-button danger"
                          onClick={() => deleteExam(exam.id)}
                        >
                          Delete exam
                        </button>
                      </div>

                      {exam.subjects.length === 0 ? (
                        <p className="exam-muted">
                          No subjects yet. Add a subject to begin building this
                          exam&apos;s syllabus.
                        </p>
                      ) : (
                        exam.subjects.map((subject) => (
                          <div className="exam-subject" key={subject.id}>
                            <div className="exam-subject-head">
                              <span className="exam-subject-name">
                                {subject.title}
                              </span>

                              <div className="exam-small-actions">
                                <button
                                  className="exam-button secondary"
                                  onClick={() =>
                                    addChapter(exam.id, subject.id)
                                  }
                                >
                                  + Chapter
                                </button>

                                <button
                                  className="exam-button secondary"
                                  onClick={() =>
                                    renameItem(exam.id, subject.id)
                                  }
                                >
                                  Rename
                                </button>

                                <button
                                  className="exam-button danger"
                                  onClick={() =>
                                    deleteSubject(exam.id, subject.id)
                                  }
                                >
                                  Delete
                                </button>
                              </div>
                            </div>

                            {subject.chapters.length === 0 && (
                              <p
                                className="exam-muted"
                                style={{ padding: "0 13px" }}
                              >
                                No chapters added.
                              </p>
                            )}

                            {subject.chapters.map((chapter) => (
                              <div className="exam-chapter" key={chapter.id}>
                                <div className="exam-chapter-head">
                                  <span>{chapter.title}</span>

                                  <div className="exam-small-actions">
                                    <button
                                      className="exam-button secondary"
                                      onClick={() =>
                                        addTopic(
                                          exam.id,
                                          subject.id,
                                          chapter.id
                                        )
                                      }
                                    >
                                      + Topic
                                    </button>

                                    <button
                                      className="exam-button secondary"
                                      onClick={() =>
                                        renameItem(
                                          exam.id,
                                          subject.id,
                                          chapter.id
                                        )
                                      }
                                    >
                                      Rename
                                    </button>

                                    <button
                                      className="exam-button danger"
                                      onClick={() =>
                                        deleteChapter(
                                          exam.id,
                                          subject.id,
                                          chapter.id
                                        )
                                      }
                                    >
                                      Delete
                                    </button>
                                  </div>
                                </div>

                                {chapter.topics.length === 0 && (
                                  <p
                                    className="exam-muted"
                                    style={{ padding: "0 13px" }}
                                  >
                                    No topics added.
                                  </p>
                                )}

                                {chapter.topics.map((topic) => (
                                  <div className="exam-topic" key={topic.id}>
                                    <span className="exam-topic-name">
                                      {topic.title}
                                    </span>

                                    <div className="exam-checks">
                                      <label className="exam-check">
                                        <input
                                          type="checkbox"
                                          checked={topic.studied}
                                          onChange={(event) =>
                                            toggleTopic(
                                              exam.id,
                                              subject.id,
                                              chapter.id,
                                              topic.id,
                                              "studied",
                                              event.target.checked
                                            )
                                          }
                                        />
                                        Studied
                                      </label>

                                      <label className="exam-check">
                                        <input
                                          type="checkbox"
                                          checked={topic.revised}
                                          onChange={(event) =>
                                            toggleTopic(
                                              exam.id,
                                              subject.id,
                                              chapter.id,
                                              topic.id,
                                              "revised",
                                              event.target.checked
                                            )
                                          }
                                        />
                                        Revised
                                      </label>

                                      <button
                                        className="exam-button secondary"
                                        onClick={() =>
                                          renameItem(
                                            exam.id,
                                            subject.id,
                                            chapter.id,
                                            topic.id
                                          )
                                        }
                                      >
                                        Rename
                                      </button>

                                      <button
                                        className="exam-button danger"
                                        onClick={() =>
                                          deleteTopic(
                                            exam.id,
                                            subject.id,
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
                              </div>
                            ))}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </section>
              );
            })
          )}
        </div>
      </div>
    </main>
  );
}
