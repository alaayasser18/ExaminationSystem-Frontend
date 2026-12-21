import { useCallback, useEffect, useState } from "react";
import { getStudentProfile, getStudentCourses, startExam, getExamResult } from "./api.js";
import { TakeExam, ExamResult } from "./StudentExam.jsx";
import Icon from "./Icon.jsx";

const TONES = {
  NotStarted: "badge-neutral",
  InProgress: "badge-warning",
  Submitted: "badge-info",
  Expired: "badge-fail",
};

export default function StudentDashboard({ student, onLogout }) {
  const id = student.studentId;
  const key = "activeExam:" + id; // remembers which exam is open, so a refresh can reopen it
  const [resuming, setResuming] = useState(() => !!sessionStorage.getItem(key));
  const [data, setData] = useState(null);
  const [view, setView] = useState(null); // { session } or { result }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = useCallback(async (task) => {
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }, []);

  const load = useCallback(
    () =>
      run(async () => {
        const [profile, courses] = await Promise.all([getStudentProfile(id), getStudentCourses(id)]);
        setData({ profile, courses });
      }),
    [id, run]
  );

  useEffect(() => {
    load();
    const examId = sessionStorage.getItem(key);
    if (!examId) return;
    // after a refresh: reopen the same exam; the backend returns the saved answers and the remaining time
    run(async () => {
      try {
        setView({ session: await startExam(id, Number(examId)) });
      } catch {
        sessionStorage.removeItem(key); // already submitted or expired: just show the dashboard
      }
    }).finally(() => setResuming(false));
  }, [load]);

  const open = (examId) =>
    run(async () => {
      const session = await startExam(id, examId);
      sessionStorage.setItem(key, examId);
      setView({ session });
    });
  const showResult = (examId) => run(async () => setView({ result: await getExamResult(id, examId) }));
  const back = () => {
    sessionStorage.removeItem(key);
    setView(null);
    load();
  };

  const profile = data?.profile;

  return (
    <div className="app-body" style={{ minHeight: "100vh" }}>
      <header className="topbar">
        <div className="topbar-left">
          <h1 className="topbar-title">{student.studentName}</h1>
          <span className="muted">
            ID {id}
            {profile && ` · ${profile.departmentName} · ${profile.branchName}`}
          </span>
        </div>
        <button type="button" className="btn-secondary btn-sm" onClick={() => {
            sessionStorage.removeItem(key);
            onLogout();
          }}>
          <Icon name="logout" size={15} />
          <span>Logout</span>
        </button>
      </header>

      <main className="main-content">
        {error && (
          <div className="alert alert-error alert-banner" role="alert">
            <span>{error}</span>
            <button type="button" className="btn-secondary btn-sm" onClick={back}>
              Reload
            </button>
          </div>
        )}

        {view?.session ? (
          <TakeExam
            session={view.session}
            onBack={back}
            onSubmitted={() => {
              sessionStorage.removeItem(key);
              showResult(view.session.examId);
            }}
          />
        ) : view?.result ? (
          <ExamResult result={view.result} onBack={back} />
        ) : resuming ? (
          <p className="muted">Reopening your exam...</p>
        ) : !data ? (
          busy && <p className="muted">Loading...</p>
        ) : (
          <>
            <div className="summary-grid">
              {[
                ["courses", "Courses", profile.enrolledCoursesCount],
                ["exam", "Exams taken", profile.totalExamsTaken],
                ["check", "Completed", profile.completedExamsCount],
                ["award", "Average score", profile.averageScore ?? "-"],
              ].map(([icon, label, value]) => (
                <div className="stat-card" key={label}>
                  <div className="stat-icon">
                    <Icon name={icon} size={20} />
                  </div>
                  <div className="stat-content">
                    <strong className="stat-val">{value}</strong>
                    <span className="stat-label">{label}</span>
                  </div>
                </div>
              ))}
            </div>

            {data.courses.length === 0 && <p className="muted">You are not enrolled in any course yet.</p>}

            {data.courses.map((c) => (
              <section className="card student-course" key={c.courseId}>
                <h2 className="section-title">{c.courseName}</h2>
                {c.topics.length > 0 && (
                  <p className="muted">Topics: {c.topics.map((t) => t.topicName).join(", ")}</p>
                )}
                {c.exams.length === 0 ? (
                  <p className="muted">No exams yet.</p>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          {["Exam", "Date", "Minutes", "Questions", "Status", "Score", ""].map((h, i) => (
                            <th key={i}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {c.exams.map((e) => (
                          <tr key={e.examId}>
                            <td>{e.title}</td>
                            <td className="tabular">{e.examDate ? e.examDate.slice(0, 10) : "-"}</td>
                            <td className="tabular">{e.duration}</td>
                            <td className="tabular">{e.questionsCount}</td>
                            <td>
                              <span
                                className={`badge ${e.result ? (e.result.startsWith("Pass") ? "badge-pass" : "badge-fail") : TONES[e.status] || "badge-neutral"}`}
                              >
                                {e.result || e.status}
                              </span>
                            </td>
                            <td className="tabular">{e.score ?? "-"}</td>
                            <td>
                              {(e.canStart || e.canResume) && (
                                <button type="button" className="btn-primary btn-sm" disabled={busy} onClick={() => open(e.examId)}>
                                  {e.canResume ? "Resume" : "Start"}
                                </button>
                              )}
                              {e.canViewResult && (
                                <button type="button" className="btn-secondary btn-sm" disabled={busy} onClick={() => showResult(e.examId)}>
                                  View result
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            ))}
          </>
        )}
      </main>
    </div>
  );
}