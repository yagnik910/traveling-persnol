import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function Modal({ title, onClose, children, locked = false, size = 'lg' }) {
  const ref = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !locked) onClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, locked]);

  const width = size === 'sm' ? 'max-w-md' : size === 'xl' ? 'max-w-3xl' : 'max-w-xl';

  return (
    <div
      className="animate-fade fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !locked) onClose();
      }}
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`animate-pop modal-panel w-full ${width} overflow-y-auto rounded-t-2xl bg-card shadow-2xl outline-none sm:rounded-2xl`}
      >
        <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-line sm:hidden" aria-hidden="true" />
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-card px-5 py-4 sm:px-6">
          <h2 className="font-display text-lg font-bold">{title}</h2>
          <button onClick={onClose} disabled={locked} className="icon-btn -mr-2" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6">{children}</div>
      </div>
    </div>
  );
}
