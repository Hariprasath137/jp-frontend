// src/components/HoldAmountSection.tsx
import { useState } from "react";
import { createPortal } from "react-dom";
import { IndianRupee, CheckCircle2, Edit, X, Loader2, Wallet } from "lucide-react";
import type { Bike, HoldPayment } from "../types";
import { cn } from "../lib/utils";

interface HoldAmountSectionProps {
  bike: Bike;
  onSave: (updates: Partial<Bike>) => Promise<void>;
}

export default function HoldAmountSection({ bike, onSave }: HoldAmountSectionProps) {
  const remaining = Number(bike.holdAmount || 0);
  const history = bike.holdHistory || [];
  const isCleared = remaining === 0 && (bike.holdCleared || history.length > 0);

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"pay" | "edit">("pay");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  if (remaining === 0 && !isCleared) return null;

  const openModal = (defaultMode: "pay" | "edit") => {
    setMode(defaultMode);
    setAmount(defaultMode === "edit" ? String(remaining) : "");
    setNote("");
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (isNaN(num) || num < 0) return;

    setSaving(true);
    try {
      if (mode === "pay") {
        if (num <= 0) return;
        const paidNow = Math.min(num, remaining);
        const nextBalance = Math.max(0, remaining - paidNow);
        const entry: HoldPayment = {
          id: Date.now().toString(),
          amount: paidNow,
          date: new Date().toISOString().split("T")[0],
          note: note.trim() || "Partial payment",
        };
        await onSave({
          holdAmount: nextBalance,
          holdCleared: nextBalance === 0,
          holdHistory: [...history, entry],
        });
      } else {
        await onSave({
          holdAmount: num,
          holdCleared: num === 0,
        });
      }
      setOpen(false);
    } catch {
      alert("Failed to update hold amount.");
    } finally {
      setSaving(false);
    }
  };

  const handleFullClear = async () => {
    if (remaining <= 0) return;
    setSaving(true);
    try {
      const entry: HoldPayment = {
        id: Date.now().toString(),
        amount: remaining,
        date: new Date().toISOString().split("T")[0],
        note: note.trim() || "Final settlement",
      };
      await onSave({
        holdAmount: 0,
        holdCleared: true,
        holdHistory: [...history, entry],
      });
      setOpen(false);
    } catch {
      alert("Failed to clear hold amount.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div
        className={cn(
          "mt-3 p-3.5 rounded-2xl border space-y-2.5",
          isCleared
            ? "bg-emerald-500/[0.08] border-emerald-400/25"
            : "bg-amber-500/[0.08] border-amber-400/25"
        )}
      >
        <div className="flex justify-between items-center gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className={cn(
                "w-8 h-8 rounded-xl flex items-center justify-center border",
                isCleared
                  ? "bg-emerald-500/15 border-emerald-400/25 text-emerald-400"
                  : "bg-amber-500/15 border-amber-400/25 text-amber-400"
              )}
            >
              {isCleared ? <CheckCircle2 size={16} /> : <Wallet size={16} />}
            </div>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">
                Hold / Pending Amount
              </p>
              {isCleared ? (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300 mt-0.5">
                  Cleared ✓
                </span>
              ) : (
                <p className="font-display text-sm font-bold text-amber-300 flex items-center tabular-nums mt-0.5">
                  <IndianRupee size={13} />
                  {remaining.toLocaleString("en-IN")} Pending
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => openModal(isCleared ? "edit" : "pay")}
            className={cn(
              "px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all active:scale-95 border",
              isCleared
                ? "bg-white/[0.06] border-emerald-400/30 text-emerald-300 hover:bg-emerald-500/15"
                : "btn-copper border-amber-400/40"
            )}
          >
            <Edit size={12} /> {isCleared ? "Edit" : "Pay / Edit"}
          </button>
        </div>

        {history.length > 0 && (
          <div className="pt-2 border-t border-white/[0.07] space-y-1.5">
            {history.map((h) => (
              <div
                key={h.id}
                className="flex justify-between items-center text-[11px] text-slate-400 font-medium"
              >
                <span className="truncate pr-2">
                  Paid ({new Date(h.date).toLocaleDateString("en-GB")})
                  {h.note ? ` • ${h.note}` : ""}
                </span>
                <span className="font-bold text-emerald-400 shrink-0 tabular-nums">
                  ₹{h.amount.toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* UPDATE / PAY MODAL */}
      {open &&
        createPortal(
          <div
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[999] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[360px] moto-card rounded-[2rem] p-5 shadow-[0_32px_90px_rgba(0,0,0,0.95)] space-y-4 animate-in zoom-in-95 duration-200"
            >
              <div className="flex justify-between items-center">
                <h3 className="font-display text-base font-bold text-white">
                  Update Hold Amount
                </h3>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-8 h-8 bg-white/[0.07] hover:bg-white/[0.14] rounded-full flex items-center justify-center text-slate-300 border border-white/10 cursor-pointer transition-colors"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="bg-black/35 px-4 py-3 rounded-2xl border border-white/[0.08] flex justify-between items-center text-xs font-bold">
                <span className="text-slate-400">Current Pending:</span>
                <span className="font-display text-base font-bold text-amber-400 tabular-nums">
                  ₹{remaining.toLocaleString("en-IN")}
                </span>
              </div>

              {remaining > 0 && (
                <div className="grid grid-cols-2 gap-1.5 bg-black/40 p-1 rounded-2xl border border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("pay");
                      setAmount("");
                    }}
                    className={cn(
                      "py-2 rounded-xl text-xs font-bold border-none cursor-pointer transition-all",
                      mode === "pay"
                        ? "btn-copper"
                        : "bg-transparent text-slate-400 hover:text-white"
                    )}
                  >
                    Record Payment
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("edit");
                      setAmount(String(remaining));
                    }}
                    className={cn(
                      "py-2 rounded-xl text-xs font-bold border-none cursor-pointer transition-all",
                      mode === "edit"
                        ? "btn-copper"
                        : "bg-transparent text-slate-400 hover:text-white"
                    )}
                  >
                    Edit Balance
                  </button>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1.5">
                    {mode === "pay" ? "Amount Paid Now (₹)" : "Set Remaining Pending (₹)"}
                  </label>
                  <input
                    type="number"
                    required
                    min={mode === "pay" ? 1 : 0}
                    max={mode === "pay" ? remaining : undefined}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={mode === "pay" ? "e.g. 2000" : "0"}
                    className="w-full px-4 py-3 rounded-xl moto-input font-display text-xl font-bold"
                  />
                  {mode === "pay" && Number(amount) > 0 && (
                    <p className="text-[11px] font-semibold text-slate-400 mt-1.5 tabular-nums">
                      New Pending Balance:{" "}
                      <span className="text-white font-bold">
                        ₹{Math.max(0, remaining - Number(amount)).toLocaleString("en-IN")}
                      </span>
                    </p>
                  )}
                </div>

                {mode === "pay" && (
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1.5">
                      Note (Optional)
                    </label>
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="e.g. GPay / Cash after RC handed over"
                      className="w-full px-4 py-2.5 rounded-xl moto-input text-sm font-medium"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-3.5 rounded-2xl btn-copper font-display font-bold text-sm flex justify-center items-center gap-2 border-none cursor-pointer"
                >
                  {saving ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : mode === "pay" ? (
                    "Save Payment"
                  ) : (
                    "Update Balance"
                  )}
                </button>

                {remaining > 0 && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleFullClear}
                    className="w-full py-3 rounded-2xl bg-emerald-500/12 text-emerald-300 border border-emerald-400/30 font-bold text-xs hover:bg-emerald-500/20 flex justify-center items-center gap-1.5 cursor-pointer transition-all active:scale-95"
                  >
                    <CheckCircle2 size={15} /> Mark Full ₹
                    {remaining.toLocaleString("en-IN")} as Cleared
                  </button>
                )}
              </form>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
