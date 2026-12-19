import { useState } from "react";
import { PASS_MARK } from "./config.js";
import Icon from "./Icon.jsx";

const BUCKETS = [
  { label: "0-59", min: 0, max: 59 },
  { label: "60-69", min: 60, max: 69 },
  { label: "70-79", min: 70, max: 79 },
  { label: "80-89", min: 80, max: 89 },
  { label: "90-100", min: 90, max: 100 },
];

const fmt = (d) => (d ? new Date(d).toLocaleString() : "-");
const statusOf = (r) => {
  if (!r.startTime) return "Not taken";
  if (!r.submitTime) return "In progress";
  if (r.score == null) return "Pending correction";
  return "Completed";
};
const resultOf = (r) => (r.score == null ? "-" : r.score >= PASS_MARK ? "Pass" : "Fail");

export default function StudentsTab({ courseName, students, busy, correctingKey, onCorrect, onViewAnswers }) {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState("score");
  const [sortDir, setSortDir] = useState("desc");

  const enrolledCount = new Set(students.map((r) => r.studentId)).size;
  const tookCount = students.filter((r) => !!r.startTime).length;
  const graded = students.filter((r) => r.score !== null && r.score !== undefined);
  const passedCount = graded.filter((r) => r.score >= PASS_MARK).length;
  const failedCount = graded.filter((r) => r.score < PASS_MARK).length;
  const passRate = graded.length ? ((passedCount / graded.length) * 100).toFixed(1) + "%" : "-";
  const scores = graded.map((r) => r.score);
  const average = graded.length ? (scores.reduce((s, v) => s + v, 0) / graded.length).toFixed(1) : "-";
  const highest = graded.length ? Math.max(...scores) : "-";
  const lowest = graded.length ? Math.min(...scores) : "-";

  const bucketCounts = BUCKETS.map((b) => ({
    ...b,
    count: graded.filter((r) => r.score >= b.min && r.score <= b.max).length,
  }));
  const maxBucket = Math.max(1, ...bucketCounts.map((b) => b.count));

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "score" || key === "submitTime" ? "desc" : "asc");
    }
  };

  const sortIcon = (key) => {
    if (sortKey !== key) return <Icon name="sort" size={13} className="sort-icon muted-icon" />;
    return <Icon name={sortDir === "asc" ? "sort-up" : "sort-down"} size={13} className="sort-icon" />;
  };

  const query = search.trim().toLowerCase();
  const filtered = students.filter((r) => {
    if (filter === "taken" && !r.startTime) return false;
    if (filter === "not" && r.startTime) return false;
    if (filter === "passed" && (r.score == null || r.score < PASS_MARK)) return false;
    if (filter === "failed" && (r.score == null || r.score >= PASS_MARK)) return false;
    if (query) {
      const nameMatch = (r.studentName || "").toLowerCase().includes(query);
      const emailMatch = (r.email || "").toLowerCase().includes(query);
      if (!nameMatch && !emailMatch) return false;
    }
    return true;
  });

  const shown = [...filtered].sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1;
    if (sortKey === "score") {
      if (a.score == null && b.score == null) return 0;
      if (a.score == null) return 1;
      if (b.score == null) return -1;
      return (a.score - b.score) * dir;
    }
    if (sortKey === "submitTime") {
      if (!a.submitTime && !b.submitTime) return 0;
      if (!a.submitTime) return 1;
      if (!b.submitTime) return -1;
      return (new Date(a.submitTime) - new Date(b.submitTime)) * dir;
    }
    const val = (r) => {
      if (sortKey === "status") return statusOf(r);
      if (sortKey === "result") return resultOf(r);
      return r[sortKey] || "";
    };
    return String(val(a)).localeCompare(String(val(b))) * dir;
  });

  const exportCsv = () => {
    const rows = [
      ["Student", "Email", "Exam", "Status", "Submitted", "Score", "Result"],
      ...shown.map((r) => [
        r.studentName,
        r.email || "",
        r.examTitle || "",
        statusOf(r),
        r.submitTime || "",
        r.score ?? "",
        resultOf(r),
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" }));
    a.download = courseName + " - grades.csv";
    a.click();
  };

  if (students.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">
          <Icon name="students" size={28} />
        </div>
        <h3>No students yet</h3>
        <p className="muted">Enrolled students and their exam attempts will appear here.</p>
      </div>
    );
  }

  const statItems = [
    { label: "Enrolled", val: enrolledCount, icon: "students", tone: "info" },
    { label: "Took exam", val: tookCount, icon: "exam", tone: "primary" },
    { label: `Passed (≥${PASS_MARK}%)`, val: passedCount, icon: "check", tone: "success" },
    { label: `Failed (<${PASS_MARK}%)`, val: failedCount, icon: "cross", tone: "danger" },
    { label: "Pass rate", val: passRate, icon: "award", tone: "success" },
    { label: "Average", val: average, icon: "info", tone: "primary" },
    { label: "Highest", val: highest, icon: "sort-up", tone: "info" },
    { label: "Lowest", val: lowest, icon: "sort-down", tone: "warning" },
  ];

  return (
    <>
      <div className="summary-grid">
        {statItems.map((item) => (
          <div className="stat-card" key={item.label}>
            <div className={`stat-icon tone-${item.tone}`}>
              <Icon name={item.icon} size={16} />
            </div>
            <div className="stat-content">
              <strong className={`stat-val tone-text-${item.tone}`}>{item.val}</strong>
              <span className="stat-label">{item.label}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="dist-box">
        <div className="dist-header">
          <span className="dist-title">Score Distribution</span>
          <span className="badge badge-info">Pass mark: {PASS_MARK}%</span>
        </div>
        <div className="dist-bars">
          {bucketCounts.map((b) => {
            const pctWidth = graded.length ? Math.round((b.count / maxBucket) * 100) : 0;
            const isPassBucket = b.min >= PASS_MARK;
            return (
              <div className="dist-row" key={b.label}>
                <span className="dist-label">{b.label}</span>
                <div className="dist-track">
                  <div
                    className={"dist-fill " + (isPassBucket ? "fill-pass" : "fill-fail")}
                    style={{ width: pctWidth + "%" }}
                  />
                </div>
                <span className="dist-count">{b.count}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="toolbar">
        <div className="field inline-field search-field">
          <label htmlFor="student-search">Search students</label>
          <div className="input-with-icon">
            <Icon name="search" size={16} className="input-icon" />
            <input
              id="student-search"
              className="input"
              type="search"
              placeholder="Name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div className="field inline-field">
          <label htmlFor="student-filter">Filter by status</label>
          <select
            id="student-filter"
            className="input"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All</option>
            <option value="taken">Took the exam</option>
            <option value="not">Did not take it</option>
            <option value="passed">Passed</option>
            <option value="failed">Failed</option>
          </select>
        </div>
        <button
          type="button"
          className="btn-secondary toolbar-action"
          onClick={exportCsv}
          disabled={shown.length === 0}
        >
          <Icon name="download" size={16} />
          <span>Export CSV</span>
        </button>
      </div>

      {shown.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <Icon name="search" size={26} />
          </div>
          <h3>No matching students</h3>
          <p className="muted">Try adjusting your search query or status filter.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th><button type="button" className="sort-btn" onClick={() => toggleSort("studentName")}>Student {sortIcon("studentName")}</button></th>
                <th><button type="button" className="sort-btn" onClick={() => toggleSort("email")}>Email {sortIcon("email")}</button></th>
                <th><button type="button" className="sort-btn" onClick={() => toggleSort("examTitle")}>Exam {sortIcon("examTitle")}</button></th>
                <th><button type="button" className="sort-btn" onClick={() => toggleSort("status")}>Status {sortIcon("status")}</button></th>
                <th><button type="button" className="sort-btn" onClick={() => toggleSort("submitTime")}>Submitted {sortIcon("submitTime")}</button></th>
                <th className="num-col"><button type="button" className="sort-btn" onClick={() => toggleSort("score")}>Score {sortIcon("score")}</button></th>
                <th><button type="button" className="sort-btn" onClick={() => toggleSort("result")}>Result {sortIcon("result")}</button></th>
                <th className="actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => {
                const status = statusOf(r);
                const res = resultOf(r);
                const pending = !!r.submitTime && r.score == null;
                const canViewAnswers = !!r.submitTime && r.score != null;
                const rowKey = r.studentId + "-" + r.examId;
                const isCorrecting = correctingKey === rowKey;
                const statusClass =
                  status === "Completed"
                    ? "badge-info"
                    : status === "Pending correction" || status === "In progress"
                    ? "badge-warning"
                    : "badge-neutral";

                return (
                  <tr key={rowKey}>
                    <td className="strong-cell">{r.studentName}</td>
                    <td className="muted-cell">{r.email || "-"}</td>
                    <td>{r.examTitle || "-"}</td>
                    <td>
                      <span className={`badge ${statusClass}`}>{status}</span>
                    </td>
                    <td className="muted-cell tabular">{fmt(r.submitTime)}</td>
                    <td className="num-col tabular strong-cell">
                      {r.score == null ? "-" : `${r.score} / 100`}
                    </td>
                    <td>
                      {res === "Pass" ? (
                        <span className="badge badge-pass">
                          <Icon name="check" size={12} />
                          <span>Pass</span>
                        </span>
                      ) : res === "Fail" ? (
                        <span className="badge badge-fail">
                          <Icon name="cross" size={12} />
                          <span>Fail</span>
                        </span>
                      ) : (
                        <span className="muted-cell">-</span>
                      )}
                    </td>
                    <td className="actions-col nowrap">
                      <div className="btn-row">
                        {pending && (
                          <button
                            type="button"
                            className="btn-primary btn-sm"
                            onClick={() => onCorrect(r)}
                            disabled={busy || isCorrecting}
                          >
                            {isCorrecting && <span className="spinner" aria-hidden="true" />}
                            {isCorrecting ? "Correcting..." : "Correct"}
                          </button>
                        )}
                        {canViewAnswers && (
                          <button
                            type="button"
                            className="btn-secondary btn-sm"
                            onClick={() => onViewAnswers(r)}
                            disabled={busy}
                          >
                            <Icon name="eye" size={14} />
                            <span>Answers</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
