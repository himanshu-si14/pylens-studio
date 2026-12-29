import { useStudioStore } from '../store/useStudioStore';
import { CrossIcon } from './Icons';

export function ToastStack() {
  const toasts = useStudioStore((s) => s.toasts);
  const dismissToast = useStudioStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="toast-item" data-tone={t.tone}>
          <span>{t.message}</span>
          <button
            type="button"
            className="btn btn-icon-sm btn-ghost"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss notification"
          >
            <CrossIcon size={13} />
          </button>
        </div>
      ))}
    </div>
  );
}
