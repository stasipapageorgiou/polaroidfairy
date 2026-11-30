import './Toast.css';

export interface ToastProps {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

/** A short message above the camera button, read out by VoiceOver. */
export function Toast({ message, actionLabel, onAction }: ToastProps) {
  return (
    <div className="toast" role="status" aria-live="polite">
      <span className="toast__message">{message}</span>
      {actionLabel && onAction ? (
        <button type="button" className="toast__action" onClick={onAction}>
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
