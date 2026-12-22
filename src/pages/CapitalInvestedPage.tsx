// src/pages/CapitalInvestedPage.tsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, IndianRupee, Calendar } from "lucide-react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../firebase/config";
import { StatsPageSkeleton } from "../components/Skeletons";
import { cn } from "../lib/utils";
import AnimatedNumber from "../components/AnimatedNumber";
import RegPlateBadge from "../components/RegPlateBadge";

const getPastMonths = () => {
  const months = [];
  const d = new Date();
  for (let i = 0; i < 12; i++) {
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
    months.push({ value, label });
    d.setMonth(d.getMonth() - 1);
  }
  return months;
};

const getExpensesTotal = (b: any) =>
  Array.isArray(b.expenses)
    ? b.expenses.reduce((sum: number, exp: any) => sum + Number(exp.amount || 0), 0)
    : Number(b.expense || 0);

export default function CapitalInvestedPage() {
  const navigate = useNavigate();
  const [bikes, setBikes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const months = getPastMonths();
  const [selectedMonth, setSelectedMonth] = useState(months[0].value);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "bikes"), (snap) => {
      const data: any[] = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setBikes(data);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const filteredBikes = bikes.filter(
    (b) => b.status !== "returned" && b.purchaseDate && b.purchaseDate.startsWith(selectedMonth)
  );

  const totalBuyPrice = filteredBikes.reduce((acc, b) => acc + Number(b.purchasePrice || 0), 0);
  const totalChallan = filteredBikes.reduce((acc, b) => acc + Number(b.pendingChallan || 0), 0);
  const totalExpense = filteredBikes.reduce((acc, b) => acc + getExpensesTotal(b), 0);
  const totalExtra = totalChallan + totalExpense;
  const totalInvested = totalBuyPrice + totalExtra;

  return (
    <div className="min-h-full flex flex-col pb-28">
      <header className="sticky top-0 z-20 bg-[#0b0d13]/90 backdrop-blur-xl border-b border-white/[0.07]">
        <div className="flex items-center gap-3 px-4 pt-3.5 pb-3">
          <button
            onClick={() => navigate(-1)}
            className="w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-slate-300 flex items-center justify-center border border-white/10 cursor-pointer transition-all active:scale-90"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="font-display text-lg font-bold text-white leading-tight">
              Capital Invested
            </h1>
            <p className="text-[10px] text-violet-400 font-bold uppercase tracking-[0.2em]">
              Monthly Purchase Outflow
            </p>
          </div>
        </div>

        <div className="px-4 pb-3.5">
          <div className="relative">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="appearance-none w-full pl-10 pr-4 py-2.5 moto-input rounded-xl text-xs font-bold text-slate-200 cursor-pointer"
            >
              {months.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            <Calendar
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-violet-400 pointer-events-none"
            />
          </div>
        </div>
      </header>

      <div className="p-4">
        {loading ? (
          <StatsPageSkeleton />
        ) : (
          <div className="space-y-5">
            {/* Hero Card */}
            <div className="relative overflow-hidden rounded-[2rem] p-5.5 border border-violet-400/25 bg-gradient-to-br from-[#1d1730] via-[#141422] to-[#0f121a] shadow-2xl hero-shine animate-in zoom-in-95">
              <div className="absolute -top-12 -right-12 w-40 h-40 bg-violet-500/25 rounded-full blur-[55px] pointer-events-none" />
              <p className="relative z-10 text-[10px] font-bold text-violet-300 uppercase tracking-[0.2em] mb-1.5">
                Investment • {months.find((m) => m.value === selectedMonth)?.label}
              </p>
              <h2 className="relative z-10 font-display text-3xl font-bold text-white flex items-center mb-4 tabular-nums">
                <IndianRupee size={25} className="text-violet-400 mr-0.5" />
                <AnimatedNumber value={totalInvested} duration={650} />
              </h2>

              <div className="relative z-10 grid grid-cols-2 gap-2.5 pt-3.5 border-t border-white/10 text-xs">
                <div className="bg-white/[0.04] rounded-2xl p-3 border border-white/[0.07]">
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                    Bike Costs
                  </p>
                  <p className="font-display text-sm font-bold text-white flex items-center mt-1 tabular-nums">
                    <IndianRupee size={13} className="text-violet-300" />
                    {totalBuyPrice.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="bg-white/[0.04] rounded-2xl p-3 border border-white/[0.07]">
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                    Work + Challan
                  </p>
                  <p className="font-display text-sm font-bold text-rose-300 flex items-center mt-1 tabular-nums">
                    <IndianRupee size={13} />
                    {totalExtra.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-bold text-slate-500 uppercase text-[10px] tracking-[0.22em] mb-3 pl-1">
                Purchased Bikes ({filteredBikes.length})
              </h3>
              <div className="space-y-3">
                {filteredBikes.length === 0 ? (
                  <div className="moto-card rounded-2xl text-center text-slate-400 py-12 text-sm font-semibold">
                    No investments this month
                  </div>
                ) : (
                  filteredBikes.map((bike, idx) => {
                    const purchase = Number(bike.purchasePrice || 0);
                    const challan = Number(bike.pendingChallan || 0);
                    const expense = getExpensesTotal(bike);
                    const totalValue = purchase + challan + expense;

                    return (
                      <div
                        key={bike.id}
                        style={{ ["--i" as string]: Math.min(idx, 10) }}
                        onClick={() => navigate(`/bike/${bike.id}`)}
                        className="animate-stagger moto-card-interactive p-4 rounded-2xl cursor-pointer space-y-3"
                      >
                        <div className="flex justify-between items-start gap-2">
                          <div className="min-w-0 space-y-1.5">
                            <h4 className="font-display font-bold text-white text-[15px] truncate">
                              {bike.make} {bike.model}
                            </h4>
                            <RegPlateBadge regNo={bike.regNo} size="sm" />
                          </div>
                          <span
                            className={cn(
                              "text-[9px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider border shrink-0",
                              bike.status === "sold"
                                ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300"
                                : "bg-sky-500/15 border-sky-400/30 text-sky-300"
                            )}
                          >
                            {bike.status}
                          </span>
                        </div>

                        <div className="text-xs text-slate-400 space-y-1.5 pt-2.5 border-t border-white/[0.06] tabular-nums">
                          <p className="flex justify-between">
                            <span>Purchase Price</span>
                            <span className="text-slate-200 font-semibold">
                              ₹{purchase.toLocaleString("en-IN")}
                            </span>
                          </p>
                          {challan > 0 && (
                            <p className="flex justify-between">
                              <span>Pending Challan</span>
                              <span className="text-rose-400 font-semibold">
                                ₹{challan.toLocaleString("en-IN")}
                              </span>
                            </p>
                          )}
                          <p className="flex justify-between">
                            <span>Expenses</span>
                            <span className="text-rose-400 font-semibold">
                              ₹{expense.toLocaleString("en-IN")}
                            </span>
                          </p>
                          <p className="flex justify-between items-center border-t border-dashed border-white/10 pt-2 mt-1.5">
                            <span className="font-bold text-slate-300">Total Value</span>
                            <span className="font-display text-sm font-bold text-white">
                              ₹{totalValue.toLocaleString("en-IN")}
                            </span>
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
