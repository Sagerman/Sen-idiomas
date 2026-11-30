import { useEffect, useId, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';

/**
 * Modal de confirmación accesible sobre <dialog> nativo.
 * - Coloca `autoFocus` en la acción segura (`Cancelar`).
 * - Usa <form method="dialog"> y limpia `dialog.returnValue = ''` al cerrar.
 */
export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Eliminar fotografía',
  cancelLabel = 'Cancelar',
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      const action = dialog.returnValue;
      dialog.returnValue = '';
      if (action === 'confirm') {
        onConfirm();
      } else {
        onCancel();
      }
    };

    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onConfirm, onCancel]);

  // Fallback para light-dismiss en navegadores sin closedBy
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return;
    if ('closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;

    const isOutside = (event) => {
      const r = dialog.getBoundingClientRect();
      return (
        event.clientX < r.left ||
        event.clientX > r.right ||
        event.clientY < r.top ||
        event.clientY > r.bottom
      );
    };

    const onPointerDown = (event) => {
      pressedOutside = isOutside(event);
    };

    const onPointerUp = (event) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close('cancel');
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      {...{ closedby: 'any' }}
      aria-labelledby={titleId}
      aria-describedby={descId}
      className="sen-confirm-dialog"
    >
      <div className="p-6 sm:p-7">
        <div className="flex items-start gap-4">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center bg-[#D23228]/10 text-[#D23228]">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-2">
            <h1 id={titleId} className="text-[1.125rem] font-bold tracking-tight text-[#111111]">
              {title}
            </h1>
            <p id={descId} className="text-[0.875rem] text-[#525252] leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        <form method="dialog" className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="submit"
            value="cancel"
            autoFocus
            className="rounded-none border border-[#E5E5E5] bg-white px-5 py-2.5 text-[0.875rem] font-semibold text-[#111111] transition-colors hover:border-[#0E0E0E]"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            value="confirm"
            className="rounded-none bg-[#D23228] px-5 py-2.5 text-[0.875rem] font-semibold text-white transition-colors hover:bg-[#B5261D]"
          >
            {confirmLabel}
          </button>
        </form>
      </div>
    </dialog>
  );
}
