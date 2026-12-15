import { useEffect, useRef, useState } from "react";
import { saveAnswer, submitExam } from "./api.js";

const AUTO_SUBMIT_SECONDS = 5; // the backend rejects late submissions

export function TakeExam({ session, onBack, onSubmitted }) {
  const { studentId, examId, questions } = session;
  const [answers, setAnswers] = useState(() =>
    Object.fromEntries(questions.map((q) => [q.questionId, q.savedAnswer]))
  );
  const [deadline] = useState(() => Date.now() + session.remainingSeconds * 1000);
  const [left, setLeft] = useState(session.remainingSeconds);
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const latest = useRef(answers);
  const queue = useRef(Promise.resolve()); // keeps saves in click order
  const autoSent = useRef(false);

  const choose = (questionId, value) => {
    latest.current = { ...latest.current, [questionId]: value };
    setAnswers(latest.current);
    queue.current = queue.current
      .then(() => saveAnswer(studentId, examId, questionId, value))
      .then(() => setError(""))
      .catch((e) => setError("Answer not saved: " + e.message));
  };

  const submit = async () => {
    setSending(true);
    setError("");
    try {
      await queue.current.catch(() => {});
      await submitExam(
        studentId,
        examId,
        questions.map((q) => ({
          questionId: q.questionId,
          studentAnswer: latest.current[q.questionId] ?? null,
        }))
      );
      onSubmitted();
    } catch (e) {
      setError(e.message);
      setSending(false);
    }
  };

  useEffect(() => {
    const tick = () => {
      const seconds = Math.max(0, Math.floor((deadline - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds <= AUTO_SUBMIT_SECONDS && !autoSent.current) {
        autoSent.current = true;
        submit();
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);

  const answered = questions.filter((q) => answers[q.questionId]).length;

  return (
    <>
      <div className="card exam-bar">
        <strong>{session.title}</strong>
        <span className="tabular">{answered}/{questions.length} answered</span>
        <strong className="tabular" role="timer">
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
        </strong>
        <button type="button" className="btn-secondary btn-sm" disabled={sending} onClick={onBack}>
          Back (timer keeps running)
        </button>
      </div>
      {error && <div className="alert alert-error" role="alert">{error}</div>}

      {questions.map((q) => (
        <fieldset className="card student-course" key={q.questionId} disabled={sending}>
          <legend className="sr-only">Question {q.questionNumber}</legend>
          <p><strong>{q.questionNumber}. {q.questionText}</strong></p>
          {q.choices.map((c) => (
            <label className="opt" key={c.value}>
              <input
                type="radio"
                name={"q" + q.questionId}
                checked={answers[q.questionId] === c.value}
                onChange={() => choose(q.questionId, c.value)}
              />{" "}
              {c.text}
            </label>
          ))}
          {answers[q.questionId] && (
            <button type="button" className="btn-secondary btn-sm" onClick={() => choose(q.questionId, null)}>
              Clear answer
            </button>
          )}
        </fieldset>
      ))}

      {confirming ? (
        <div className="exam-bar">
          <span>Submit now? {questions.length - answered} unanswered. You can't change answers afterwards.</span>
          <button type="button" className="btn-primary" disabled={sending} onClick={submit}>
            {sending ? "Submitting..." : "Yes, submit"}
          </button>
          <button type="button" className="btn-secondary" disabled={sending} onClick={() => setConfirming(false)}>
            Cancel
          </button>
        </div>
      ) : (
        <button type="button" className="btn-primary" onClick={() => setConfirming(true)}>
          Submit exam
        </button>
      )}
    </>
  );
}

export function ExamResult({ result, onBack }) {
  return (
    <>
      <div className="card exam-bar">
        <strong>{result.examTitle}</strong>
        <span className="tabular">{result.correctAnswers}/{result.totalQuestions} correct</span>
        <strong className="tabular">{result.score} (pass mark {result.passMark})</strong>
        <span className={`badge ${result.passed ? "badge-pass" : "badge-fail"}`}>{result.result}</span>
        <button type="button" className="btn-secondary btn-sm" onClick={onBack}>Back to my exams</button>
      </div>
      {result.questions.map((q) => (
        <section className="card student-course" key={q.questionId}>
          <p><strong>{q.questionNumber}. {q.questionText}</strong></p>
          {q.choices.map((c) => (
            <div className={`opt ${c.isCorrect ? "right" : c.isSelected ? "wrong" : ""}`} key={c.value}>
              {c.text}
              {c.isSelected && <strong> · Your answer</strong>}
              {c.isCorrect && <strong> · Correct</strong>}
            </div>
          ))}
          {!q.studentAnswer && <p className="muted">Not answered</p>}
        </section>
      ))}
    </>
  );
}
