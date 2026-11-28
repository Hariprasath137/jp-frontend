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

  // Bike-ku hold amount-eh illa na hide pannidum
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
          "mt-2 p-3 rounded-2xl border space-y-2",
          isCleared
            ? "bg-emerald-50/70 border-emerald-200"
            : "bg-amber-50/70 border-amber-200"
        )}
      >
        <div className="flex justify-between items-center gap-2">
          <div className="flex items-center gap-2">
            <div
              className={cn(
                "w-7 h-7 rounded-lg flex items-center justify-center",
                isCleared
                  ? "bg-emerald-100 text-emerald-600"
                  : "bg-amber-100 text-amber-600"
              )}
            >
              {isCleared ? <CheckCircle2 size={15} /> : <Wallet size={15} />}
            </div>
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                Hold / Pending Amount
              </p>
              {isCleared ? (
                <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-700">
                  Cleared ✓
                </span>
              ) : (
                <p className="text-sm font-black text-amber-700 flex items-center">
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
              "px-3 py-1.5 rounded-lg text-[11px] font-extrabold flex items-center gap-1 border-none cursor-pointer transition-colors",
              isCleared
                ? "bg-white text-emerald-700 hover:bg-emerald-100"
                : "bg-amber-600 text-white hover:bg-amber-700"
            )}
          >
            <Edit size={12} /> {isCleared ? "Edit" : "Pay / Edit"}
          </button>
        </div>

        {/* Payment History Log */}
        {history.length > 0 && (
          <div className="pt-2 border-t border-black/5 space-y-1">
            {history.map((h) => (
              <div
                key={h.id}
                className="flex justify-between items-center text-[11px] text-slate-600 font-semibold"
              >
                <span className="truncate pr-2">
                  Paid ({new Date(h.date).toLocaleDateString("en-GB")})
                  {h.note ? ` • ${h.note}` : ""}
                </span>
                <span className="font-bold text-emerald-700 shrink-0">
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
            className="fixed inset-0 z-[999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[360px] bg-white rounded-3xl p-5 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-base font-black text-slate-900">
                  Update Hold Amount
                </h3>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center text-slate-500 border-none cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Current Balance Pill */}
              <div className="bg-slate-50 px-4 py-3 rounded-xl border border-slate-200 flex justify-between items-center text-xs font-bold">
                <span className="text-slate-500">Current Pending:</span>
                <span className="text-base font-black text-amber-600">
                  ₹{remaining.toLocaleString("en-IN")}
                </span>
              </div>

              {/* Mode Switcher */}
              {remaining > 0 && (
                <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("pay");
                      setAmount("");
                    }}
                    className={cn(
                      "py-2 rounded-lg text-xs font-extrabold border-none cursor-pointer",
                      mode === "pay"
                        ? "bg-slate-900 text-white"
                        : "bg-transparent text-slate-500"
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
                      "py-2 rounded-lg text-xs font-extrabold border-none cursor-pointer",
                      mode === "edit"
                        ? "bg-slate-900 text-white"
                        : "bg-transparent text-slate-500"
                    )}
                  >
                    Edit Balance
                  </button>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
                    {mode === "pay"
                      ? "Amount Paid Now (₹)"
                      : "Set Remaining Pending (₹)"}
                  </label>
                  <input
                    type="number"
                    required
                    min={mode === "pay" ? 1 : 0}
                    max={mode === "pay" ? remaining : undefined}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={mode === "pay" ? "e.g. 2000" : "0"}
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 outline-none text-xl font-black text-slate-900 focus:border-slate-900"
                  />
                  {mode === "pay" && Number(amount) > 0 && (
                    <p className="text-[11px] font-bold text-slate-500 mt-1.5">
                      New Pending Balance:{" "}
                      <span className="text-slate-900">
                        ₹{Math.max(0, remaining - Number(amount)).toLocaleString("en-IN")}
                      </span>
                    </p>
                  )}
                </div>

                {mode === "pay" && (
                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
                      Note (Optional)
                    </label>
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="e.g. GPay / Cash after RC handed over"
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 outline-none text-sm font-bold"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-3.5 rounded-xl bg-slate-900 text-white font-extrabold text-sm hover:bg-slate-800 flex justify-center items-center gap-2 border-none cursor-pointer"
                >
                  {saving ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : mode === "pay" ? (
                    "Save Payment"
                  ) : (
                    "Update Balance"
                  )}
                </button>

                {/* 1-Tap Full Clear Button */}
                {remaining > 0 && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleFullClear}
                    className="w-full py-3 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 font-extrabold text-xs hover:bg-emerald-100 flex justify-center items-center gap-1.5 cursor-pointer"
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