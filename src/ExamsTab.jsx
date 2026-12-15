import { useState } from "react";
import ConfirmModal from "./ConfirmModal.jsx";
import {
  DEFAULT_EXAM_DURATION,
  DEFAULT_MCQ_COUNT,
  DEFAULT_TF_COUNT,
  TOTAL_EXAM_POINTS,
} from "./config.js";
import Icon from "./Icon.jsx";

const LOCKED_TIP = "A student already started this exam";

export default function ExamsTab({
  exams,
  bank,
  busy,
  onViewExam,
  onGenerateExam,
  onUpdateExam,
  onDeleteExam,
}) {
  const [form, setForm] = useState({
    title: "",
    duration: DEFAULT_EXAM_DURATION,
    tfCount: DEFAULT_TF_COUNT,
    mcqCount: DEFAULT_MCQ_COUNT,
  });
  const [formError, setFormError] = useState("");
  const [editingExam, setEditingExam] = useState(null);
  const [editError, setEditError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const haveTf = bank.filter((q) => q.questionType === "TF").length;
  const haveMcq = bank.filter((q) => q.questionType === "MCQ").length;

  const tfNum = Number(form.tfCount) || 0;
  const mcqNum = Number(form.mcqCount) || 0;
  const totalQ = tfNum + mcqNum;
  const pointsPerQ = totalQ > 0 ? (TOTAL_EXAM_POINTS / totalQ).toFixed(2).replace(/\.?0+$/, "") : "-";

  const handleGenerate = async (e) => {
    e.preventDefault();
    setFormError("");
    const duration = Number(form.duration);
    const tf = Number(form.tfCount);
    const mcq = Number(form.mcqCount);

    if (!Number.isFinite(duration) || duration < 1) {
      setFormError("Duration must be at least 1 minute.");
      return;
    }
    if (tf < 0 || mcq < 0 || tf + mcq <= 0) {
      setFormError("Choose at least one question.");
      return;
    }
    if (tf > haveTf || mcq > haveMcq) {
      setFormError(
        `Not enough questions in the bank: ${haveTf} True/False and ${haveMcq} MCQ are available.`
      );
      return;
    }

    const ok = await onGenerateExam({
      title: form.title,
      duration,
      tfCount: tf,
      mcqCount: mcq,
    });
    if (ok) {
      setForm((f) => ({ ...f, title: "" }));
    }
  };

  const startEdit = (exam) => {
    setEditError("");
    setEditingExam({ examId: exam.examId, title: exam.title, duration: exam.duration });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setEditError("");
    if (!editingExam.title.trim()) {
      setEditError("Exam title is required.");
      return;
    }
    if (Number(editingExam.duration) < 1) {
      setEditError("Duration must be at least 1 minute.");
      return;
    }
    const ok = await onUpdateExam(editingExam.examId, {
      title: editingExam.title,
      duration: Number(editingExam.duration),
    });
    if (ok) {
      setEditingExam(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.examId;
    await onDeleteExam(id);
    setDeleteTarget(null);
  };

  return (
    <>
      <ConfirmModal
        open={!!deleteTarget}
        title="Delete exam"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}"? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete exam"
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {exams.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <Icon name="exam" size={28} />
          </div>
          <h3>No exams yet</h3>
          <p className="muted">Use the generator below to create a randomized exam from your question bank.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Exam</th>
                <th>Date</th>
                <th className="num-col">Duration</th>
                <th className="num-col">Attempts</th>
                <th className="actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {exams.map((x) => {
                const locked = (x.attemptsCount || 0) > 0;
                return (
                  <tr key={x.examId}>
                    <td className="strong-cell">{x.title}</td>
                    <td className="muted-cell tabular">{x.examDate}</td>
                    <td className="num-col tabular">
                      <span className="inline-meta">
                        <Icon name="clock" size={14} />
                        <span>{x.duration} min</span>
                      </span>
                    </td>
                    <td className="num-col tabular">
                      <span className={`badge ${locked ? "badge-info" : "badge-neutral"}`}>
                        {x.attemptsCount ?? 0}
                      </span>
                    </td>
                    <td className="actions-col nowrap">
                      <div className="btn-row">
                        <button
                          type="button"
                          className="btn-secondary btn-sm"
                          onClick={() => onViewExam(x)}
                          disabled={busy}
                        >
                          <Icon name="eye" size={14} />
                          <span>View questions</span>
                        </button>
                        <span className="tip-wrap" title={locked ? LOCKED_TIP : undefined}>
                          <button
                            type="button"
                            className="btn-secondary btn-sm"
                            onClick={() => startEdit(x)}
                            disabled={busy || locked}
                          >
                            <Icon name="edit" size={14} />
                            <span>Edit</span>
                          </button>
                        </span>
                        <span className="tip-wrap" title={locked ? LOCKED_TIP : undefined}>
                          <button
                            type="button"
                            className="btn-danger-soft btn-sm"
                            onClick={() => setDeleteTarget(x)}
                            disabled={busy || locked}
                          >
                            <Icon name="trash" size={14} />
                            <span>Delete</span>
                          </button>
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {editingExam && (
        <form className="form-panel edit-panel" onSubmit={handleEditSubmit}>
          <div className="form-panel-header">
            <h3>Edit exam</h3>
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="edit-exam-title">Title</label>
              <input
                id="edit-exam-title"
                className="input"
                type="text"
                value={editingExam.title}
                onChange={(e) => setEditingExam({ ...editingExam, title: e.target.value })}
                disabled={busy}
              />
            </div>
            <div className="field">
              <label htmlFor="edit-exam-duration">Duration (min)</label>
              <input
                id="edit-exam-duration"
                className="input"
                type="number"
                min="1"
                value={editingExam.duration}
                onChange={(e) => setEditingExam({ ...editingExam, duration: e.target.value })}
                disabled={busy}
              />
            </div>
          </div>
          {editError && (
            <div className="alert alert-error" role="alert">
              <Icon name="warning" size={16} />
              <span>{editError}</span>
            </div>
          )}
          <div className="form-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setEditingExam(null);
                setEditError("");
              }}
              disabled={busy}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={busy}>
              {busy && <span className="spinner" aria-hidden="true" />}
              {busy ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      )}

      <form className="form-panel" onSubmit={handleGenerate}>
        <div className="form-panel-header">
          <div>
            <h3>Generate a new exam</h3>
            <p className="muted">
              Randomly pick questions from the bank ({haveTf} True/False and {haveMcq} MCQ available).
            </p>
          </div>
          <span className="badge badge-info points-chip">
            <Icon name="award" size={14} />
            <span>Points per question: {pointsPerQ} (total {TOTAL_EXAM_POINTS})</span>
          </span>
        </div>

        <div className="form-grid">
          <div className="field">
            <label htmlFor="gen-title">Title (optional)</label>
            <input
              id="gen-title"
              className="input"
              type="text"
              placeholder="Defaults to course exam title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              disabled={busy}
            />
          </div>
          <div className="field">
            <label htmlFor="gen-duration">Duration (min)</label>
            <input
              id="gen-duration"
              className="input"
              type="number"
              min="1"
              value={form.duration}
              onChange={(e) => setForm({ ...form, duration: e.target.value })}
              disabled={busy}
            />
          </div>
          <div className="field">
            <label htmlFor="gen-tf">True/False questions</label>
            <input
              id="gen-tf"
              className="input"
              type="number"
              min="0"
              value={form.tfCount}
              onChange={(e) => setForm({ ...form, tfCount: e.target.value })}
              disabled={busy}
            />
          </div>
          <div className="field">
            <label htmlFor="gen-mcq">MCQ questions</label>
            <input
              id="gen-mcq"
              className="input"
              type="number"
              min="0"
              value={form.mcqCount}
              onChange={(e) => setForm({ ...form, mcqCount: e.target.value })}
              disabled={busy}
            />
          </div>
        </div>

        {formError && (
          <div className="alert alert-error" role="alert">
            <Icon name="warning" size={16} />
            <span>{formError}</span>
          </div>
        )}

        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? <span className="spinner" aria-hidden="true" /> : <Icon name="plus" size={16} />}
            <span>{busy ? "Generating..." : "Generate exam"}</span>
          </button>
        </div>
      </form>
    </>
  );
}
