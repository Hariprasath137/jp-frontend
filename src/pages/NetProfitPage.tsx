// src/pages/NetProfitPage.tsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, IndianRupee, Calendar, TrendingUp } from "lucide-react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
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

export default function NetProfitPage() {
  const navigate = useNavigate();
  const [bikes, setBikes] = useState<any[]>([]);
  const [maintenance, setMaintenance] = useState<any[]>([]);
  const months = getPastMonths();
  const [selectedMonth, setSelectedMonth] = useState(months[0].value);
  const [loadingBikes, setLoadingBikes] = useState(true);
  const [loadingMaint, setLoadingMaint] = useState(true);
  const loading = loadingBikes || loadingMaint;

  useEffect(() => {
    const q = query(collection(db, "bikes"), where("status", "==", "sold"));
    const unsubBikes = onSnapshot(q, (snap) => {
      const data: any[] = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setBikes(data);
      setLoadingBikes(false);
      console.log(setLoadingMaint);
    });

    const unsubMaint = onSnapshot(collection(db, "maintenance"), (snap) => {
      const data: any[] = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setMaintenance(data);
      setLoadingMaint(false);
    });

    return () => {
      unsubBikes();
      unsubMaint();
    };
  }, []);

  const filteredBikes = bikes.filter((b) => b.soldDate && b.soldDate.startsWith(selectedMonth));
  const filteredMaint = maintenance.filter((m) => m.date && m.date.startsWith(selectedMonth));

  const totalSales = filteredBikes.reduce((acc, b) => acc + Number(b.soldPrice || 0), 0);
  const totalBikeCost = filteredBikes.reduce(
    (acc, b) =>
      acc + Number(b.purchasePrice || 0) + Number(b.pendingChallan || 0) + getExpensesTotal(b),
    0
  );
  const grossProfit = totalSales - totalBikeCost;
  const totalMaintenance = filteredMaint.reduce((acc, m) => acc + Number(m.amount || 0), 0);
  const netProfit = grossProfit - totalMaintenance;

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
              Net Profit Breakdown
            </h1>
            <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-[0.2em]">
              Gross Minus Shop Bills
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
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-400 pointer-events-none"
            />
          </div>
        </div>
      </header>

      <div className="p-4">
        {loading ? (
          <StatsPageSkeleton />
        ) : (
          <div className="space-y-5">
            {/* Top Calculation Card */}
            <div className="relative overflow-hidden rounded-[2rem] p-5.5 border border-emerald-400/25 bg-gradient-to-br from-[#0f2920] via-[#111d1a] to-[#0f121a] shadow-2xl hero-shine animate-in zoom-in-95">
              <div className="absolute -top-12 -right-12 w-44 h-44 bg-emerald-500/25 rounded-full blur-[60px] pointer-events-none" />
              <div className="relative z-10 flex items-center gap-2 text-[10px] font-bold text-emerald-300 uppercase tracking-[0.2em] mb-1.5">
                <TrendingUp size={13} />
                Net Profit • {months.find((m) => m.value === selectedMonth)?.label}
              </div>
              <h2 className="relative z-10 font-display text-3xl font-bold text-white flex items-center mb-4 tabular-nums">
                <IndianRupee size={25} className="text-emerald-400 mr-0.5" />
                <AnimatedNumber value={netProfit} duration={650} />
              </h2>

              <div className="relative z-10 grid grid-cols-3 gap-2 pt-3.5 border-t border-white/10 text-[11px]">
                <div className="bg-white/[0.04] rounded-xl p-2.5 border border-white/[0.07]">
                  <p className="text-slate-400 text-[9px] font-bold uppercase tracking-wider">
                    Gross
                  </p>
                  <p className="font-display font-bold text-emerald-300 flex items-center mt-1 tabular-nums">
                    <IndianRupee size={10} />
                    {grossProfit.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="bg-white/[0.04] rounded-xl p-2.5 border border-white/[0.07]">
                  <p className="text-slate-400 text-[9px] font-bold uppercase tracking-wider">
                    Bills
                  </p>
                  <p className="font-display font-bold text-rose-300 flex items-center mt-1 tabular-nums">
                    -<IndianRupee size={10} />
                    {totalMaintenance.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="bg-white/[0.04] rounded-xl p-2.5 border border-white/[0.07] text-right">
                  <p className="text-slate-400 text-[9px] font-bold uppercase tracking-wider">
                    Sales
                  </p>
                  <p className="font-display font-bold text-white flex items-center justify-end mt-1 tabular-nums">
                    <IndianRupee size={10} />
                    {totalSales.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>
            </div>

            {/* List of Sold Bikes */}
            <div>
              <h3 className="font-bold text-slate-500 uppercase text-[10px] tracking-[0.22em] mb-3 pl-1">
                Sold Bikes ({filteredBikes.length})
              </h3>
              <div className="space-y-3">
                {filteredBikes.length === 0 ? (
                  <div className="moto-card rounded-2xl text-center text-slate-400 py-12 text-sm font-semibold">
                    No sales this month
                  </div>
                ) : (
                  filteredBikes.map((bike, idx) => {
                    const purchase = Number(bike.purchasePrice || 0);
                    const challan = Number(bike.pendingChallan || 0);
                    const expense = getExpensesTotal(bike);
                    const sold = Number(bike.soldPrice || 0);
                    const profit = sold - (purchase + challan + expense);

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
                              "font-display font-bold px-2.5 py-1 rounded-full text-xs border shrink-0 tabular-nums",
                              profit >= 0
                                ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300"
                                : "bg-rose-500/15 border-rose-400/30 text-rose-300"
                            )}
                          >
                            {profit >= 0 ? "+" : ""}₹{profit.toLocaleString("en-IN")}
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
                            <span className="font-bold text-slate-300">Sold For</span>
                            <span className="font-display text-sm font-bold text-white">
                              ₹{sold.toLocaleString("en-IN")}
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
