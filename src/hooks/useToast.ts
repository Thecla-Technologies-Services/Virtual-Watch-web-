import { useCallback, useEffect, useRef, useState } from "react";

export type ToastTone = "success" | "error";
export interface ToastState {
  message: string;
  tone: ToastTone;
}

/** Page-level toast, same look as the original inline one. Render <Toast toast={toast} /> once. */
export function useToast(duration = 3500) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const showToast = useCallback(
    (message: string, tone: ToastTone = "success") => {
      clearTimeout(timer.current);
      setToast({ message, tone });
      timer.current = setTimeout(() => setToast(null), duration);
    },
    [duration],
  );

  useEffect(() => () => clearTimeout(timer.current), []);

  return { toast, showToast };
}
