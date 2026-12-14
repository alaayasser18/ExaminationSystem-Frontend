import { HARD_QUESTION_THRESHOLD } from "./config.js";
import Icon from "./Icon.jsx";

// Shows exam questions with their choices.
// - student === false : Exam paper (correct answer marked + optional per-question stats)
// - student === true  : Student answers (right/wrong choices marked + overall x / y correct)
const choiceOf = (type, answer) => (type === "TF" ? (answer === "T" ? 1 : 2) : Number(answer));

export default function ExamPaper({ questions, student, stats }) {
  const statsMap = new Map((stats || []).map((s) => [s.questionId, s]));

  const correctCount = student
    ? questions.filter((q) => {
        if (q.grade !== null && q.grade !== undefined) return q.grade === 1;
        if (!q.studentAnswer) return false;
        return choiceOf(q.questionType, q.studentAnswer) === choiceOf(q.questionType, q.modelAnswer);
      }).length
    : 0;

  if (questions.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">
          <Icon name="exam" size={26} />
        </div>
        <h3>No questions in this exam</h3>
        <p className="muted">This exam does not contain any questions yet.</p>
      </div>
    );
  }

  return (
    <div className="paper-wrap">
      {student && (
        <div className="paper-summary-bar">
          <Icon name="award" size={18} />
          <span>
            Overall result: <strong className="tabular">{correctCount} / {questions.length} correct</strong>
          </span>
        </div>
      )}

      <div className="question-cards">
        {questions.map((q, idx) => {
          const right = choiceOf(q.questionType, q.modelAnswer);
          const picked = student && q.studentAnswer ? choiceOf(q.questionType, q.studentAnswer) : null;
          const st = !student ? statsMap.get(q.questionId) : null;
          const pct = st && st.answeredCount > 0 ? Math.round((st.correctCount / st.answeredCount) * 100) : null;
          const isHard = pct !== null && pct < HARD_QUESTION_THRESHOLD;

          return (
            <article className="question-card" key={q.questionId}>
              <div className="question-card-head">
                <div className="question-lead">
                  <span className="q-num tabular">{idx + 1}</span>
                  <div className="question-title-wrap">
                    <span className="badge badge-type">{q.questionType}</span>
                    <h3 className="question-text">{q.questionText}</h3>
                  </div>
                </div>

                {!student && st && (
                  <div className="q-stat-box">
                    {pct === null ? (
                      <span className="muted-cell">No attempts yet</span>
                    ) : (
                      <>
                        <div className="q-stat-meta">
                          <span className="tabular">
                            <strong>{pct}%</strong> correct ({st.correctCount}/{st.answeredCount})
                          </span>
                          {isHard && <span className="badge badge-fail">Hard</span>}
                        </div>
                        <div className="q-progress-track">
                          <div
                            className={`q-progress-fill ${isHard ? "fill-fail" : "fill-pass"}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              <ul className="choice-list">
                {q.choices.map((c, cIdx) => {
                  const isCorrectChoice = c.choiceId === right;
                  const isPickedChoice = student && c.choiceId === picked;
                  const isWrongPicked = isPickedChoice && picked !== right;

                  let rowClass = "choice-row";
                  if (isCorrectChoice) rowClass += " is-correct";
                  if (isWrongPicked) rowClass += " is-wrong";

                  const badgeLabel =
                    q.questionType === "TF"
                      ? c.choiceId === 1
                        ? "T"
                        : "F"
                      : String.fromCharCode(65 + cIdx);

                  return (
                    <li key={c.choiceId} className={rowClass}>
                      <span className="choice-letter">{badgeLabel}</span>
                      <span className="choice-text">{c.choiceText}</span>
                      <span className="choice-status">
                        {isCorrectChoice && (
                          <span className="choice-tag tag-right">
                            <Icon name="check" size={14} />
                            <span>
                              {isPickedChoice ? "Student answer · Correct" : "Correct answer"}
                            </span>
                          </span>
                        )}
                        {isWrongPicked && (
                          <span className="choice-tag tag-wrong">
                            <Icon name="cross" size={14} />
                            <span>Student answer · Wrong</span>
                          </span>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>

              {student && picked === null && (
                <div className="no-answer-chip">
                  <Icon name="warning" size={14} />
                  <span>No answer</span>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
