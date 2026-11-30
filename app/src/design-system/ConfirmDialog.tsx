import { useEffect, useRef } from 'react';
import { PrimaryButton, SecondaryButton } from './Button';
import './ConfirmDialog.css';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** A native modal dialog that confirms an action. Escape and Cancel both cancel. */
export function ConfirmDialog({ open, title, confirmLabel, cancelLabel = 'Cancel', destructive, onConfirm, onCancel }: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="confirm"
      aria-labelledby="confirm-title"
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
    >
      <h2 id="confirm-title" className="confirm__title">
        {title}
      </h2>
      <div className="confirm__actions">
        <SecondaryButton onClick={onCancel} autoFocus>
          {cancelLabel}
        </SecondaryButton>
        <PrimaryButton destructive={destructive} onClick={onConfirm}>
          {confirmLabel}
        </PrimaryButton>
      </div>
    </dialog>
  );
}
