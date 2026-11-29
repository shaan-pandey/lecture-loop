"use client";

import { useEffect, type ReactNode } from "react";

/** Bottom sheet on phones, centred dialog on tablet/desktop. Esc and backdrop close it. */
export default function Sheet({ label, onClose, children, wide }: { label: string; onClose?: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 md:items-center md:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(e) => e.stopPropagation()}
        className={`slide-up max-h-[90dvh] w-full overflow-y-auto rounded-t-[28px] bg-white px-5 pb-8 pt-3 md:rounded-[28px] md:pt-6 ${wide ? "md:max-w-[640px]" : "md:max-w-[480px]"}`}
      >
        <div className="mx-auto mb-4 h-1.5 w-11 rounded-full bg-line md:hidden" />
        {children}
      </div>
    </div>
  );
}
