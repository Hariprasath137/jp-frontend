// src/components/SuccessAlert.tsx
import { CheckCircle2 } from "lucide-react";

interface SuccessAlertProps {
  isOpen: boolean;
  title: string;
  message: string;
}

export default function SuccessAlert({ isOpen, title, message }: SuccessAlertProps) {
  if (!isOpen) return null;

  return (
    <div className="absolute inset-0 z-[110] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-150">
      <div className="relative w-full max-w-[290px] moto-card rounded-[2rem] p-6 shadow-[0_32px_80px_rgba(0,0,0,0.9)] flex flex-col items-center text-center animate-in zoom-in-95 duration-200 overflow-hidden">
        <div className="absolute -top-12 w-40 h-28 rounded-full bg-emerald-500/25 blur-[50px] pointer-events-none" />
        <div className="relative w-16 h-16 bg-emerald-500/15 border border-emerald-400/35 text-emerald-400 rounded-full flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/20 animate-check-pop">
          <CheckCircle2 size={36} />
        </div>
        <h3 className="relative font-display text-xl font-bold text-white mb-1.5">
          {title}
        </h3>
        <p className="relative text-sm font-medium text-slate-400 leading-relaxed">
          {message}
        </p>
      </div>
    </div>
  );
}
