import { useCallback, useEffect, useRef, useState } from "react";
import {
  correctStudentExam,
  deleteExam,
  generateExam,
  getCourses,
  getCourseStudents,
  getExamQuestions,
  getExams,
  getExamStats,
  getQuestions,
  getStudentAnswers,
  getTopics,
  updateExam,
} from "./api.js";
import ExamPaper from "./ExamPaper.jsx";
import ExamsTab from "./ExamsTab.jsx";
import Icon from "./Icon.jsx";
import Questions from "./Questions.jsx";
import StudentsTab from "./StudentsTab.jsx";
import Toast from "./Toast.jsx";

const TABS = [
  { key: "students", label: "Students and grades", icon: "students" },
  { key: "exams", label: "Exams", icon: "exam" },
  { key: "questions", label: "Questions", icon: "question" },
  { key: "topics", label: "Topics", icon: "topic" },
];

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "IN";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Dashboard({ instructor, onLogout }) {
  const [courses, setCourses] = useState([]);
  const [selected, setSelected] = useState(null);
  const [tab, setTab] = useState("students");
  const [students, setStudents] = useState([]);
  const [topics, setTopics] = useState([]);
  const [exams, setExams] = useState([]);
  const [bank, setBank] = useState([]);
  const [paper, setPaper] = useState(null);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [courseLoading, setCourseLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [correctingKey, setCorrectingKey] = useState("");
  const [loadError, setLoadError] = useState("");
  const [retryFn, setRetryFn] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const toastIdRef = useRef(1);
  const tabRefs = useRef([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (type, text) => {
      if (!text) return;
      const id = toastIdRef.current++;
      setToasts((prev) => [...prev, { id, type, text }]);
      setTimeout(() => dismissToast(id), 4000);
    },
    [dismissToast]
  );

  const setMsg = useCallback(
    (text) => {
      if (text) addToast("success", text);
    },
    [addToast]
  );

  const run = useCallback(
    async (fn, { isLoad = false } = {}) => {
      setLoadError("");
      setRetryFn(null);
      setBusy(true);
      try {
        await fn();
        return true;
      } catch (e) {
        const message = e.message || "Something went wrong.";
        addToast("error", message);
        if (isLoad) {
          setLoadError(message);
          setRetryFn(() => () => run(fn, { isLoad: true }));
        }
        return false;
      } finally {
        setBusy(false);
      }
    },
    [addToast]
  );

  const loadCourses = useCallback(async () => {
    setCoursesLoading(true);
    setLoadError("");
    setRetryFn(null);
    try {
      const list = await getCourses(instructor.instructorId);
      setCourses(list);
    } catch (e) {
      const message = e.message || "Failed to load courses.";
      setLoadError(message);
      setRetryFn(() => loadCourses);
      addToast("error", message);
    } finally {
      setCoursesLoading(false);
    }
  }, [instructor.instructorId, addToast]);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const loadCourseData = async (course) => {
    setCourseLoading(true);
    try {
      const id = instructor.instructorId;
      const [tp, ex, bk] = await Promise.all([
        getTopics(course.courseId),
        getExams(id, course.courseId),
        getQuestions(course.courseId),
      ]);
      const st = await getCourseStudents(id, course.courseId, ex);
      setStudents(st);
      setTopics(tp);
      setExams(ex);
      setBank(bk);
    } finally {
      setCourseLoading(false);
    }
  };

  const openCourse = (course) => {
    setSelected(course);
    setTab("students");
    setPaper(null);
    setSidebarOpen(false);
    run(() => loadCourseData(course), { isLoad: true });
  };

  const backToCourses = () => {
    setSelected(null);
    setPaper(null);
    setLoadError("");
    setRetryFn(null);
    setSidebarOpen(false);
  };

  const reloadBank = async () => {
    if (!selected) return;
    setBank(await getQuestions(selected.courseId));
  };

  const handleCorrect = (r) => {
    const key = r.studentId + "-" + r.examId;
    setCorrectingKey(key);
    run(async () => {
      try {
        const res = await correctStudentExam(r.examId, r.studentId);
        const st = await getCourseStudents(instructor.instructorId, selected.courseId);
        setStudents(st);
        setMsg(`Corrected ${r.studentName}: ${res.score} / 100.`);
      } finally {
        setCorrectingKey("");
      }
    });
  };

  const viewExam = (exam) =>
    run(async () => {
      const [questions, stats] = await Promise.all([
        getExamQuestions(exam.examId),
        getExamStats(exam.examId),
      ]);
      setPaper({
        examId: exam.examId,
        title: exam.title,
        student: false,
        questions,
        stats,
      });
    });

  const viewAnswers = (r) =>
    run(async () => {
      const questions = await getStudentAnswers(r.examId, r.studentId);
      setPaper({
        title: `${r.studentName} - ${r.examTitle}`,
        student: true,
        questions,
      });
    });

  const handleGenerateExam = (payload) =>
    run(async () => {
      const exam = await generateExam(selected.courseId, payload);
      const id = instructor.instructorId;
      const [ex, bk] = await Promise.all([
        getExams(id, selected.courseId),
        getQuestions(selected.courseId),
      ]);
      const st = await getCourseStudents(id, selected.courseId, ex);
      setExams(ex);
      setBank(bk);
      setStudents(st);
      setMsg(
        `Exam created: ${exam.title} (${payload.tfCount + payload.mcqCount} random questions from the course question bank).`
      );
    });

  const handleUpdateExam = (examId, payload) =>
    run(async () => {
      await updateExam(examId, payload);
      const id = instructor.instructorId;
      const ex = await getExams(id, selected.courseId);
      const st = await getCourseStudents(id, selected.courseId, ex);
      setExams(ex);
      setStudents(st);
      setMsg("Exam updated.");
    });

  const handleDeleteExam = (examId) =>
    run(async () => {
      await deleteExam(examId);
      const id = instructor.instructorId;
      const [ex, bk] = await Promise.all([
        getExams(id, selected.courseId),
        getQuestions(selected.courseId),
      ]);
      const st = await getCourseStudents(id, selected.courseId, ex);
      setExams(ex);
      setBank(bk);
      setStudents(st);
      if (paper?.examId === examId) setPaper(null);
      setMsg("Exam deleted.");
    });

  const handleTabKeyDown = (e, index) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = (index + 1) % TABS.length;
      setTab(TABS[next].key);
      setPaper(null);
      tabRefs.current[next]?.focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prev = (index - 1 + TABS.length) % TABS.length;
      setTab(TABS[prev].key);
      setPaper(null);
      tabRefs.current[prev]?.focus();
    }
  };

  return (
    <div className="app-shell">
      <Toast toasts={toasts} onDismiss={dismissToast} />

      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`} aria-label="Main navigation">
        <div className="sidebar-top">
          <div className="sidebar-brand">
            <div className="sidebar-logo" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path
                  d="M3 9L12 4L21 9L12 14L3 9Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path
                  d="M6 11V17C6 19 8.7 20.5 12 20.5C15.3 20.5 18 19 18 17V11"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div>
              <div className="sidebar-title">ITI Exam</div>
              <div className="sidebar-subtitle">Instructor Portal</div>
            </div>
            <button
              type="button"
              className="btn-ghost btn-icon sidebar-close-btn"
              aria-label="Close navigation"
              onClick={() => setSidebarOpen(false)}
            >
              <Icon name="close" size={18} />
            </button>
          </div>

          <nav className="sidebar-nav">
            <button
              type="button"
              className={`nav-item ${!selected ? "active" : ""}`}
              onClick={backToCourses}
            >
              <Icon name="courses" size={18} />
              <span>My Courses</span>
            </button>

            {courses.length > 0 && (
              <div className="nav-section">
                <div className="nav-section-label">Assigned Courses</div>
                {courses.map((c) => (
                  <button
                    key={c.courseId}
                    type="button"
                    className={`nav-subitem ${selected?.courseId === c.courseId ? "active" : ""}`}
                    onClick={() => openCourse(c)}
                    disabled={busy || courseLoading}
                  >
                    <span className="nav-dot" aria-hidden="true" />
                    <span className="nav-subtext">{c.courseName}</span>
                  </button>
                ))}
              </div>
            )}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="instructor-card">
            <div className="avatar" aria-hidden="true">
              {getInitials(instructor.instructorName)}
            </div>
            <div className="instructor-meta">
              <div className="instructor-name">{instructor.instructorName}</div>
              <div className="instructor-dept">
                {instructor.departmentName} · {instructor.branchName}
              </div>
            </div>
          </div>
          <button type="button" className="btn-secondary btn-block" onClick={onLogout}>
            <Icon name="logout" size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="app-body">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn-ghost btn-icon menu-btn"
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
            >
              <Icon name="menu" size={20} />
            </button>
            <nav className="breadcrumb" aria-label="Breadcrumb">
              {selected ? (
                <>
                  <button type="button" className="breadcrumb-link" onClick={backToCourses}>
                    My Courses
                  </button>
                  <span className="breadcrumb-sep" aria-hidden="true">/</span>
                  <span className="breadcrumb-current">{selected.courseName}</span>
                </>
              ) : (
                <h1 className="topbar-title">My Courses</h1>
              )}
            </nav>
          </div>
          {selected && (
            <button type="button" className="btn-secondary btn-sm" onClick={backToCourses}>
              <Icon name="chevron-left" size={15} />
              <span>All courses</span>
            </button>
          )}
        </header>

        <main className="main-content">
          {loadError && (
            <div className="alert alert-error alert-banner" role="alert">
              <div className="alert-lead">
                <Icon name="warning" size={18} />
                <span>{loadError}</span>
              </div>
              {retryFn && (
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={retryFn}
                  disabled={busy || coursesLoading}
                >
                  Retry
                </button>
              )}
            </div>
          )}

          {!selected && (
            <section className="courses-section">
              <div className="section-header">
                <div>
                  <h2 className="section-title">My Courses</h2>
                  <p className="muted">Select a course to view students, exams, questions, and topics.</p>
                </div>
              </div>

              {coursesLoading ? (
                <div className="courses-grid" aria-busy="true" aria-label="Loading courses">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="card course-card skeleton-card">
                      <div className="skeleton skeleton-badge" />
                      <div className="skeleton skeleton-line lg" />
                      <div className="skeleton skeleton-line sm" />
                      <div className="skeleton skeleton-btn" />
                    </div>
                  ))}
                </div>
              ) : courses.length === 0 ? (
                <div className="card empty-state">
                  <div className="empty-icon">
                    <Icon name="courses" size={28} />
                  </div>
                  <h3>No courses assigned</h3>
                  <p className="muted">Courses assigned to your account will appear here.</p>
                </div>
              ) : (
                <div className="courses-grid">
                  {courses.map((c, idx) => (
                    <article key={c.courseId} className="card course-card">
                      <div className="course-card-top">
                        <span className={`course-badge accent-${idx % 4}`} aria-hidden="true">
                          {getInitials(c.courseName)}
                        </span>
                        <span className="course-count-chip">
                          <Icon name="students" size={14} />
                          <span>{c.studentsCount} students</span>
                        </span>
                      </div>
                      <h3 className="course-title">{c.courseName}</h3>
                      <div className="course-card-footer">
                        <button
                          type="button"
                          className="btn-primary btn-block"
                          onClick={() => openCourse(c)}
                          disabled={busy || courseLoading}
                        >
                          Open
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {selected && (
            <section className="card workspace-card">
              <div className="workspace-header">
                <div className="workspace-title-group">
                  <span className="course-badge accent-0" aria-hidden="true">
                    {getInitials(selected.courseName)}
                  </span>
                  <div>
                    <h1 className="workspace-title">{selected.courseName}</h1>
                    <p className="muted">Course workspace</p>
                  </div>
                </div>
                {!courseLoading && (
                  <div className="workspace-chips">
                    <span className="meta-chip">
                      <Icon name="students" size={14} />
                      <span>{selected.studentsCount} enrolled</span>
                    </span>
                    <span className="meta-chip">
                      <Icon name="exam" size={14} />
                      <span>{exams.length} exams</span>
                    </span>
                    <span className="meta-chip">
                      <Icon name="question" size={14} />
                      <span>{bank.length} questions</span>
                    </span>
                  </div>
                )}
              </div>

              <div className="tabs" role="tablist" aria-label="Course sections">
                {TABS.map((t, index) => (
                  <button
                    key={t.key}
                    ref={(el) => {
                      tabRefs.current[index] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.key}
                    className={`tab-btn ${tab === t.key ? "active" : ""}`}
                    onClick={() => {
                      setTab(t.key);
                      setPaper(null);
                    }}
                    onKeyDown={(e) => handleTabKeyDown(e, index)}
                  >
                    <Icon name={t.icon} size={16} />
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>

              {courseLoading ? (
                <div className="skeleton-workspace" aria-busy="true" aria-label="Loading course details">
                  <div className="summary-grid">
                    {[1, 2, 3, 4].map((n) => (
                      <div key={n} className="stat-card skeleton-stat">
                        <div className="skeleton skeleton-circle" />
                        <div className="skeleton skeleton-line sm" />
                        <div className="skeleton skeleton-line md" />
                      </div>
                    ))}
                  </div>
                  <div className="skeleton-table">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <div key={n} className="skeleton skeleton-row" />
                    ))}
                  </div>
                </div>
              ) : (
                <div role="tabpanel">
                  {tab === "students" && (
                    <StudentsTab
                      courseName={selected.courseName}
                      students={students}
                      busy={busy}
                      correctingKey={correctingKey}
                      onCorrect={handleCorrect}
                      onViewAnswers={viewAnswers}
                    />
                  )}

                  {tab === "exams" && (
                    <ExamsTab
                      exams={exams}
                      bank={bank}
                      busy={busy}
                      onViewExam={viewExam}
                      onGenerateExam={handleGenerateExam}
                      onUpdateExam={handleUpdateExam}
                      onDeleteExam={handleDeleteExam}
                    />
                  )}

                  {tab === "questions" && (
                    <Questions
                      courseId={selected.courseId}
                      bank={bank}
                      busy={busy}
                      reload={reloadBank}
                      run={run}
                      setMsg={setMsg}
                    />
                  )}

                  {tab === "topics" &&
                    (topics.length === 0 ? (
                      <div className="empty-state">
                        <div className="empty-icon">
                          <Icon name="topic" size={26} />
                        </div>
                        <h3>No topics yet</h3>
                        <p className="muted">Topics added to this course will be listed here.</p>
                      </div>
                    ) : (
                      <ul className="topics-grid">
                        {topics.map((t, i) => (
                          <li key={t.topicId} className="topic-item">
                            <span className="topic-index">{i + 1}</span>
                            <span>{t.topicName}</span>
                          </li>
                        ))}
                      </ul>
                    ))}
                </div>
              )}
            </section>
          )}

          {paper && (
            <section className="card paper-card">
              <div className="paper-header">
                <div>
                  <h2 className="section-title">{paper.title}</h2>
                  <p className="muted">
                    {paper.student ? "Student answer review" : "Exam paper & question difficulty"}
                  </p>
                </div>
                <div className="btn-row no-print">
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => window.print()}
                  >
                    Print
                  </button>
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => setPaper(null)}
                  >
                    <Icon name="close" size={15} />
                    <span>Close</span>
                  </button>
                </div>
              </div>
              <ExamPaper questions={paper.questions} student={paper.student} stats={paper.stats} />
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
