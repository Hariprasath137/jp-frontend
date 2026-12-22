// src/components/ConfirmAlert.tsx
import type { ReactNode } from "react";
import { Loader2, AlertTriangle } from "lucide-react";
import { cn } from "../lib/utils";

interface ConfirmAlertProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isLoading?: boolean;
  isDanger?: boolean;
  icon?: ReactNode;
}

export default function ConfirmAlert({
  isOpen,
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  onConfirm,
  onCancel,
  isLoading = false,
  isDanger = true,
  icon,
}: ConfirmAlertProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-150">
      <div className="relative moto-card rounded-[2rem] p-6 w-full max-w-[330px] shadow-[0_32px_80px_rgba(0,0,0,0.9)] flex flex-col items-center text-center animate-in zoom-in-95 duration-200 overflow-hidden">
        <div
          className={cn(
            "absolute -top-12 w-40 h-28 rounded-full blur-[50px] pointer-events-none",
            isDanger ? "bg-rose-500/25" : "bg-orange-500/25"
          )}
        />

        <div
          className={cn(
            "relative w-16 h-16 rounded-2xl flex items-center justify-center mb-5 border shadow-lg",
            isDanger
              ? "bg-rose-500/12 border-rose-500/30 text-rose-400"
              : "bg-orange-500/12 border-orange-500/30 text-orange-400"
          )}
        >
          {icon || <AlertTriangle size={28} />}
        </div>

        <h3 className="relative font-display text-xl font-bold text-white mb-2 m-0 tracking-tight">
          {title}
        </h3>
        <p className="relative text-slate-400 font-medium text-sm mb-7 m-0 leading-relaxed">
          {message}
        </p>

        <div className="relative flex w-full gap-2.5">
          <button
            onClick={onCancel}
            disabled={isLoading}
            className="flex-1 py-3.5 rounded-2xl bg-white/[0.06] hover:bg-white/[0.11] text-slate-300 font-bold text-sm transition-all cursor-pointer border border-white/10 active:scale-95"
          >
            {cancelText}
          </button>

          <button
            onClick={onConfirm}
            disabled={isLoading}
            className={cn(
              "flex-1 py-3.5 rounded-2xl font-bold text-sm transition-all flex justify-center items-center shadow-lg cursor-pointer border-none active:scale-95",
              isDanger
                ? "bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-rose-500/30 hover:brightness-110"
                : "btn-copper",
              isLoading && "opacity-70 cursor-not-allowed"
            )}
          >
            {isLoading ? <Loader2 size={18} className="animate-spin" /> : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
