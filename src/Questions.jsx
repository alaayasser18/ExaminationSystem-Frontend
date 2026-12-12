import { useState } from "react";
import { saveQuestion, deleteQuestion } from "./api.js";
import ConfirmModal from "./ConfirmModal.jsx";
import { QUESTIONS_PAGE_SIZE } from "./config.js";
import Icon from "./Icon.jsx";

const empty = { questionId: null, type: "MCQ", text: "", choices: ["", "", "", ""], correct: 1, tf: "T" };
const USED_TIP = "Cannot modify a question already used in an exam";

export default function Questions({ courseId, bank, busy, reload, run, setMsg }) {
  const [form, setForm] = useState(empty);
  const [formError, setFormError] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const mcqCount = bank.filter((q) => q.questionType === "MCQ").length;
  const tfCount = bank.filter((q) => q.questionType === "TF").length;

  const query = search.trim().toLowerCase();
  const filtered = bank.filter((q) => {
    if (typeFilter !== "ALL" && q.questionType !== typeFilter) return false;
    if (query && !(q.questionText || "").toLowerCase().includes(query)) return false;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / QUESTIONS_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * QUESTIONS_PAGE_SIZE;
  const pageItems = filtered.slice(startIdx, startIdx + QUESTIONS_PAGE_SIZE);

  const answerText = (q) => {
    const id = q.questionType === "TF" ? (q.modelAnswer === "T" ? 1 : 2) : Number(q.modelAnswer);
    return q.choices.find((c) => c.choiceId === id)?.choiceText;
  };

  const edit = (q) => {
    if (q.usedInExam) return;
    setFormError("");
    setForm({
      questionId: q.questionId,
      type: q.questionType,
      text: q.questionText,
      choices: q.questionType === "MCQ" ? q.choices.map((c) => c.choiceText) : ["", "", "", ""],
      correct: q.questionType === "MCQ" ? Number(q.modelAnswer) : 1,
      tf: q.questionType === "TF" ? q.modelAnswer : "T",
    });
  };

  const submit = (e) => {
    e.preventDefault();
    const texts = form.choices.map((c) => c.trim());
    if (!form.text.trim()) {
      setFormError("Question text is required.");
      return;
    }
    if (form.type === "MCQ" && (texts.some((c) => !c) || new Set(texts.map((c) => c.toLowerCase())).size < 4)) {
      setFormError("An MCQ needs 4 different, non-empty choices.");
      return;
    }
    const q =
      form.type === "MCQ"
        ? {
          questionText: form.text.trim(),
          questionType: "MCQ",
          modelAnswer: String(form.correct),
          choices: texts.map((c, i) => ({ choiceId: i + 1, choiceText: c })),
        }
        : {
          questionText: form.text.trim(),
          questionType: "TF",
          modelAnswer: form.tf,
          choices: [
            { choiceId: 1, choiceText: "True" },
            { choiceId: 2, choiceText: "False" },
          ],
        };
    setFormError("");
    const isEditing = !!form.questionId;
    run(async () => {
      await saveQuestion(courseId, { ...q, questionId: form.questionId });
      await reload();
      setForm(empty);
      setMsg(isEditing ? "Question updated." : "Question added.");
    });
  };

  const confirmDelete = () => {
    if (!deleteTarget || deleteTarget.usedInExam) return;
    const q = deleteTarget;
    run(async () => {
      try {
        await deleteQuestion(courseId, q.questionId);
        await reload();
        if (form.questionId === q.questionId) setForm(empty);
        setMsg("Question deleted.");
      } finally {
        setDeleteTarget(null);
      }
    });
  };

  return (
    <>
      <ConfirmModal
        open={!!deleteTarget}
        title="Delete question"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.questionText}"?`
            : ""
        }
        confirmLabel="Delete question"
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <div className="bank-summary">
        <span className="meta-chip">Total: <strong className="tabular">{bank.length}</strong></span>
        <span className="meta-chip">MCQ: <strong className="tabular">{mcqCount}</strong></span>
        <span className="meta-chip">True/False: <strong className="tabular">{tfCount}</strong></span>
      </div>

      <div className="toolbar">
        <div className="field inline-field search-field">
          <label htmlFor="q-search">Search questions</label>
          <div className="input-with-icon">
            <Icon name="search" size={16} className="input-icon" />
            <input
              id="q-search"
              className="input"
              type="search"
              placeholder="Search question text..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>
        <div className="field inline-field">
          <label htmlFor="q-type-filter">Type</label>
          <select
            id="q-type-filter"
            className="input"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">All</option>
            <option value="MCQ">MCQ</option>
            <option value="TF">True / False</option>
          </select>
        </div>
      </div>

      {bank.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <Icon name="question" size={28} />
          </div>
          <h3>No questions yet</h3>
          <p className="muted">Add your first MCQ or True/False question below.</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <Icon name="search" size={26} />
          </div>
          <h3>No questions match your search</h3>
          <p className="muted">Try another search keyword or switch the question type filter.</p>
        </div>
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Question</th>
                  <th>Correct answer</th>
                  <th>Status</th>
                  <th className="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((q) => (
                  <tr key={q.questionId}>
                    <td>
                      <span className="badge badge-type">{q.questionType}</span>
                    </td>
                    <td>{q.questionText}</td>
                    <td className="strong-cell">{answerText(q)}</td>
                    <td>
                      {q.usedInExam ? (
                        <span className="badge badge-warning">
                          <Icon name="lock" size={12} />
                          <span>Used in exam</span>
                        </span>
                      ) : (
                        <span className="muted-cell">-</span>
                      )}
                    </td>
                    <td className="actions-col nowrap">
                      <div className="btn-row">
                        <span className="tip-wrap" title={q.usedInExam ? USED_TIP : undefined}>
                          <button
                            type="button"
                            className="btn-secondary btn-sm"
                            onClick={() => edit(q)}
                            disabled={busy || q.usedInExam}
                          >
                            <Icon name="edit" size={14} />
                            <span>Edit</span>
                          </button>
                        </span>
                        <span className="tip-wrap" title={q.usedInExam ? USED_TIP : undefined}>
                          <button
                            type="button"
                            className="btn-danger-soft btn-sm"
                            onClick={() => setDeleteTarget(q)}
                            disabled={busy || q.usedInExam}
                          >
                            <Icon name="trash" size={14} />
                            <span>Delete</span>
                          </button>
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="pagination" role="navigation" aria-label="Question bank pages">
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => setPage(safePage - 1)}
                disabled={safePage <= 1}
              >
                <Icon name="chevron-left" size={15} />
                <span>Previous</span>
              </button>
              <div className="page-numbers">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`btn-sm ${n === safePage ? "btn-primary" : "btn-secondary"}`}
                    aria-current={n === safePage ? "page" : undefined}
                    onClick={() => setPage(n)}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => setPage(safePage + 1)}
                disabled={safePage >= totalPages}
              >
                <span>Next</span>
                <Icon name="chevron-right" size={15} />
              </button>
            </div>
          )}
        </>
      )}

      <form className="form-panel" onSubmit={submit}>
        <div className="form-panel-header">
          <div>
            <h3>{form.questionId ? "Edit question" : "Add a question"}</h3>
            <p className="muted">
              {form.type === "MCQ"
                ? "Provide 4 distinct choices and select the correct answer."
                : "Enter the statement and choose whether it is True or False."}
            </p>
          </div>
        </div>

        <div className="form-grid">
          <div className="field">
            <label htmlFor="q-form-type">Type</label>
            <select
              id="q-form-type"
              className="input"
              value={form.type}
              disabled={busy || !!form.questionId}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
            >
              <option value="MCQ">MCQ (4 choices)</option>
              <option value="TF">True / False</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="q-form-text">Question text</label>
            <input
              id="q-form-text"
              className="input"
              type="text"
              placeholder="Write the question..."
              value={form.text}
              onChange={(e) => setForm({ ...form, text: e.target.value })}
              disabled={busy}
            />
          </div>

          {form.type === "MCQ" ? (
            form.choices.map((c, i) => (
              <div className={`field radio-choice-row ${form.correct === i + 1 ? "selected" : ""}`} key={i}>
                <div className="radio-choice-top">
                  <label htmlFor={`q-choice-${i}`}>Choice {String.fromCharCode(65 + i)}</label>
                  <label className="radio-pill" htmlFor={`q-correct-${i}`}>
                    <input
                      id={`q-correct-${i}`}
                      type="radio"
                      name="correct"
                      checked={form.correct === i + 1}
                      onChange={() => setForm({ ...form, correct: i + 1 })}
                      disabled={busy}
                    />
                    <span>Correct answer</span>
                  </label>
                </div>
                <input
                  id={`q-choice-${i}`}
                  className="input"
                  type="text"
                  placeholder={`Option ${String.fromCharCode(65 + i)}`}
                  value={c}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      choices: form.choices.map((x, k) => (k === i ? e.target.value : x)),
                    })
                  }
                  disabled={busy}
                />
              </div>
            ))
          ) : (
            <div className="field">
              <label htmlFor="q-form-tf">Correct answer</label>
              <select
                id="q-form-tf"
                className="input"
                value={form.tf}
                onChange={(e) => setForm({ ...form, tf: e.target.value })}
                disabled={busy}
              >
                <option value="T">True</option>
                <option value="F">False</option>
              </select>
            </div>
          )}
        </div>

        {formError && (
          <div className="alert alert-error" role="alert">
            <Icon name="warning" size={16} />
            <span>{formError}</span>
          </div>
        )}

        <div className="form-actions">
          {form.questionId && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setForm(empty);
                setFormError("");
              }}
              disabled={busy}
            >
              Cancel
            </button>
          )}
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? (
              <span className="spinner" aria-hidden="true" />
            ) : (
              <Icon name={form.questionId ? "check" : "plus"} size={16} />
            )}
            <span>{busy ? "Saving..." : form.questionId ? "Save changes" : "Add question"}</span>
          </button>
        </div>
      </form>
    </>
  );
}
