import Icon from "./Icon.jsx";

export default function Toast({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="toast-stack" aria-live="polite" aria-atomic="true">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast toast-${t.type === "error" ? "error" : "success"}`}
          role={t.type === "error" ? "alert" : "status"}
        >
          <span className="toast-icon">
            <Icon name={t.type === "error" ? "warning" : "check"} size={16} />
          </span>
          <span className="toast-text">{t.text}</span>
          <button
            type="button"
            className="btn-ghost btn-icon toast-close"
            aria-label="Dismiss notification"
            onClick={() => onDismiss(t.id)}
          >
            <Icon name="close" size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
