"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AlertTriangle, Info, X } from "lucide-react";

const DialogCtx = createContext(null);

export function DialogProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const [visible, setVisible] = useState(false);
  const resolverRef = useRef(null);
  const closeTimerRef = useRef(null);

  const openDialog = useCallback((cfg) => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setDialog(cfg);
    requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)));
  }, []);

  const close = useCallback((result) => {
    setVisible(false);
    if (resolverRef.current) {
      resolverRef.current(result);
      resolverRef.current = null;
    }
    closeTimerRef.current = setTimeout(() => setDialog(null), 240);
  }, []);

  const confirmDialog = useCallback((opts) => {
    const cfg = typeof opts === "string" ? { message: opts } : opts;
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      openDialog({
        mode: "confirm",
        title: cfg.title || "Confirm Action",
        message: cfg.message || "Are you sure you want to proceed?",
        confirmLabel: cfg.confirmLabel || "Confirm",
        cancelLabel: cfg.cancelLabel || "Cancel",
        tone: cfg.tone || "danger",
      });
    });
  }, [openDialog]);

  const alertDialog = useCallback((opts) => {
    const cfg = typeof opts === "string" ? { message: opts } : opts;
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      openDialog({
        mode: "alert",
        title: cfg.title || "Notice",
        message: cfg.message || "",
        confirmLabel: cfg.confirmLabel || "OK",
        tone: cfg.tone || "info",
      });
    });
  }, [openDialog]);

  useEffect(() => {
    if (!dialog) return;
    const onKey = (e) => {
      if (e.key === "Escape") close(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog, close]);

  return (
    <DialogCtx.Provider value={{ confirm: confirmDialog, alert: alertDialog }}>
      {children}
      {dialog && (
        <div
          className={`fixed inset-0 z-[100] bg-ink/75 backdrop-blur-[2px] grid place-items-center p-4 transition-opacity duration-200 ease-out ${
            visible ? "opacity-100" : "opacity-0"
          }`}
          onClick={() => close(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="fa-dialog-title"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md bg-smoke border border-taupe/60 rounded-[4px] shadow-2xl overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              visible ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 translate-y-2"
            }`}
          >
            <div className="h-1 bg-bordeaux w-full" />
            <div className="p-6 sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-[4px] bg-bordeaux/10 border border-bordeaux/30 text-bordeaux grid place-items-center shrink-0">
                    {dialog.tone === "danger" ? <AlertTriangle size={18} strokeWidth={1.6} /> : <Info size={18} strokeWidth={1.6} />}
                  </div>
                  <div>
                    <p className="text-[0.62rem] tracking-[0.3em] uppercase text-taupe">BinFahad Fabric&apos;s</p>
                    <h2 id="fa-dialog-title" className="font-serif text-2xl text-ink leading-tight">{dialog.title}</h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => close(false)}
                  aria-label="Close dialog"
                  className="p-1.5 text-stone hover:text-ink transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <p className="mt-5 text-sm text-stone leading-relaxed">{dialog.message}</p>

              <div className="mt-7 flex items-center justify-end gap-3">
                {dialog.mode === "confirm" && (
                  <button
                    type="button"
                    onClick={() => close(false)}
                    className="btn btn-outline-dark rounded-[4px] !py-2.5 !px-5 !min-h-[42px] text-[0.7rem]"
                  >
                    {dialog.cancelLabel}
                  </button>
                )}
                <button
                  type="button"
                  autoFocus
                  onClick={() => close(true)}
                  className="btn btn-primary rounded-[4px] !py-2.5 !px-6 !min-h-[42px] text-[0.7rem]"
                >
                  {dialog.confirmLabel}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DialogCtx.Provider>
  );
}

export const useDialog = () => useContext(DialogCtx);
