import React, { useCallback, useEffect, useRef, useState } from "react";
import "./Toast.css";

export interface ToastMessage {
  text: string;
  /** e.g. "he" when `text` is Hebrew */
  lang?: string;
  /** A smaller line under the text */
  detail?: string;
}

export type ShowToast = (message: ToastMessage) => void;

interface ShownToast extends ToastMessage {
  id: number;
}

/** The toast to show (if any), and a function to show one for `duration` ms */
export function useToast(duration = 4500): [ShownToast | null, ShowToast] {
  const [toast, setToast] = useState<ShownToast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const nextId = useRef(0);

  const show = useCallback<ShowToast>(
    (message) => {
      clearTimeout(timer.current);
      setToast({ ...message, id: nextId.current++ });
      timer.current = setTimeout(() => setToast(null), duration);
    },
    [duration]
  );

  useEffect(() => () => clearTimeout(timer.current), []);

  return [toast, show];
}

/**
 * A small message floating above the bottom of the screen. The live region is
 * always mounted so screen readers announce each new message. It never takes
 * clicks, so it can't get in the way of the text behind it.
 */
export function Toast({ toast }: { toast: ShownToast | null }) {
  return (
    <div className="Toast" role="status" aria-live="polite">
      {toast && (
        <div key={toast.id} className="Toast__bubble">
          <span className="Toast__text" lang={toast.lang} dir="auto">
            {toast.text}
          </span>
          {toast.detail && (
            <span className="Toast__detail">{toast.detail}</span>
          )}
        </div>
      )}
    </div>
  );
}
