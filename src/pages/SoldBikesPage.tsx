// src/pages/SoldBikesPage.tsx
import { useState, useEffect, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle,
  IndianRupee,
  Calendar,
  Bike as BikeIcon,
  TrendingUp,
  Banknote,
  Landmark,
} from "lucide-react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase/config";
import { cn } from "../lib/utils";
import { BikeListSkeleton } from "../components/Skeletons";
import AnimatedNumber from "../components/AnimatedNumber";
import RegPlateBadge from "../components/RegPlateBadge";
import { useScrollRestore } from "../hooks/useScrollRestore";

export default function SoldBikesPage() {
  const navigate = useNavigate();
  const [bikes, setBikes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [monthFilter, setMonthFilter] = useState<string>("all");
  const [modeFilter, setModeFilter] = useState<"all" | "cash" | "finance">("all");

  useEffect(() => {
    const q = query(collection(db, "bikes"), where("status", "==", "sold"));
    const unsub = onSnapshot(q, (snap) => {
      const data: any[] = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      data.sort(
        (a, b) => new Date(b.soldDate || 0).getTime() - new Date(a.soldDate || 0).getTime()
      );
      setBikes(data);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const availableMonths = useMemo(() => {
    const months = new Set(
      bikes.filter((b) => b.soldDate).map((b) => b.soldDate.substring(0, 7))
    );
    return Array.from(months).sort().reverse();
  }, [bikes]);

  const filteredBikes = useMemo(() => {
    return bikes.filter((bike) => {
      const matchMonth =
        monthFilter === "all" || (bike.soldDate && bike.soldDate.startsWith(monthFilter));
      const matchMode =
        modeFilter === "all" || bike.saleMode === modeFilter;
      return matchMonth && matchMode;
    });
  }, [bikes, monthFilter, modeFilter]);

  const { highlightId, saveScrollPosition } = useScrollRestore(
    "jp_sold_scroll",
    `${monthFilter}|${modeFilter}`,
    !loading
  );

  const totalSales = filteredBikes.reduce((acc, b) => acc + Number(b.soldPrice || 0), 0);

  return (
    <div className="min-h-full flex flex-col pb-28">
      {/* Header (Sticky) */}
      <div className="sticky top-0 z-20 bg-[#0b0d13]/90 backdrop-blur-xl border-b border-white/[0.07]">
        <div className="px-4 pt-3.5 pb-3 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-slate-300 flex items-center justify-center border border-white/10 cursor-pointer transition-all active:scale-90"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="font-display text-lg font-bold text-white leading-tight">
                Sold Bikes
              </h1>
              <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-[0.2em] tabular-nums">
                {filteredBikes.length} Delivered
              </p>
            </div>
          </div>
        </div>

        {/* Month Filter + Cash / Finance Filter */}
        <div className="px-4 pb-3 space-y-2">
          <div className="relative w-full">
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="appearance-none w-full pl-10 pr-4 py-2.5 moto-input rounded-xl text-xs font-bold text-slate-200 cursor-pointer"
            >
              <option value="all">All Time Sales</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {new Date(m + "-01").toLocaleDateString("en-US", {
                    month: "long",
                    year: "numeric",
                  })}
                </option>
              ))}
            </select>
            <Calendar
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-400 pointer-events-none"
            />
          </div>

          <div className="flex gap-1.5 p-1 rounded-2xl bg-black/40 border border-white/[0.06]">
            {[
              { id: "all", label: "All Modes" },
              { id: "cash", label: "On Cash" },
              { id: "finance", label: "Finance" },
            ].map((tab) => {
              const active = modeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setModeFilter(tab.id as "all" | "cash" | "finance")}
                  className={cn(
                    "flex-1 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all border-none cursor-pointer",
                    active
                      ? tab.id === "finance"
                        ? "bg-violet-500/25 text-violet-200 border border-violet-400/30"
                        : "bg-emerald-500/20 text-emerald-200"
                      : "bg-transparent text-slate-400 hover:text-white"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Hero Stats Bar */}
      {!loading && filteredBikes.length > 0 && (
        <div className="px-4 pt-4">
          <div className="relative overflow-hidden rounded-[1.75rem] p-5 border border-emerald-400/25 bg-gradient-to-br from-[#10261f] via-[#101c1a] to-[#0f131a] shadow-xl flex justify-between items-center animate-in zoom-in-95">
            <div className="absolute -top-10 -right-8 w-36 h-36 bg-emerald-500/20 rounded-full blur-[50px] pointer-events-none" />
            <div className="relative z-10">
              <p className="text-[10px] font-bold text-emerald-300 uppercase tracking-[0.2em]">
                Total Sales Revenue
              </p>
              <p className="font-display text-2xl font-bold text-white flex items-center mt-1.5 tabular-nums">
                <IndianRupee size={20} className="text-emerald-400 mr-0.5" />
                <AnimatedNumber value={totalSales} duration={600} />
              </p>
            </div>
            <div className="relative z-10 w-12 h-12 bg-emerald-500/15 border border-emerald-400/30 text-emerald-400 rounded-2xl flex items-center justify-center">
              <CheckCircle size={22} />
            </div>
          </div>
        </div>
      )}

      {/* List */}
      <div className="p-4">
        {loading ? (
          <BikeListSkeleton />
        ) : filteredBikes.length === 0 ? (
          <div className="moto-card rounded-3xl flex flex-col items-center justify-center py-16 text-slate-500">
            <CheckCircle size={40} className="mb-3 text-slate-700" />
            <p className="font-display font-bold text-slate-300">No sales records found.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5">
            {filteredBikes.map((bike, idx) => {
              const purchase = Number(bike.purchasePrice || 0);
              const expenses =
                bike.expenses?.reduce((sum: number, exp: any) => sum + exp.amount, 0) || 0;
              const pending = Number(bike.pendingChallan || 0);
              const sold = Number(bike.soldPrice || 0);
              const profit = sold - (purchase + expenses + pending);

              return (
                <Link
                  to={`/bike/${bike.id}`}
                  key={bike.id}
                  data-scroll-item={bike.id}
                  onClick={() => bike.id && saveScrollPosition(bike.id)}
                  style={{ ["--i" as string]: Math.min(idx, 10) }}
                  className={cn(
                    "animate-stagger moto-card-interactive p-3.5 rounded-[1.35rem] flex flex-col gap-3 cursor-pointer no-underline",
                    highlightId === bike.id &&
                      "ring-2 ring-emerald-400/80 border-emerald-400/50 shadow-[0_0_24px_-4px_rgba(16,185,129,0.45)]"
                  )}
                >
                  <div className="flex gap-3.5">
                    <div className="w-20 h-20 rounded-xl bg-[#0e1017] overflow-hidden shrink-0 border border-white/10">
                      {bike.images?.[0] ? (
                        <img
                          src={bike.images[0]}
                          className="w-full h-full object-cover pointer-events-none select-none"
                          alt={bike.model}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <BikeIcon className="text-slate-700" size={24} />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-center gap-1.5">
                      <h3 className="font-display text-[15px] font-bold text-white truncate leading-tight">
                        {bike.make} {bike.model}
                      </h3>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <RegPlateBadge regNo={bike.regNo} size="sm" />
                        {bike.saleMode && (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border",
                              bike.saleMode === "cash"
                                ? "bg-emerald-500/12 border-emerald-400/25 text-emerald-300"
                                : "bg-violet-500/12 border-violet-400/25 text-violet-300"
                            )}
                          >
                            {bike.saleMode === "cash" ? (
                              <Banknote size={9} />
                            ) : (
                              <Landmark size={9} />
                            )}
                            {bike.saleMode === "cash" ? "Cash" : "Finance"}
                            {bike.saleMode === "finance" && bike.financeProvider
                              ? ` • ${bike.financeProvider}`
                              : ""}
                          </span>
                        )}
                      </div>

                      {bike.soldDate && (
                        <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                          <Calendar size={11} className="text-emerald-400" />
                          Sold {new Date(bike.soldDate).toLocaleDateString("en-GB")}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Deal Breakdown Strip */}
                  <div className="flex justify-between items-center pt-3 border-t border-dashed border-white/10">
                    <div>
                      <p className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.18em]">
                        Final Price
                      </p>
                      <p className="font-display text-sm font-bold text-white flex items-center mt-0.5 tabular-nums">
                        <IndianRupee size={12} className="text-slate-400" />
                        {sold.toLocaleString("en-IN")}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.18em] mb-0.5">
                        Net Profit
                      </p>
                      <span
                        className={cn(
                          "font-display text-xs font-bold inline-flex items-center gap-0.5 px-2.5 py-1 rounded-full border tabular-nums",
                          profit >= 0
                            ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300"
                            : "bg-rose-500/15 border-rose-400/30 text-rose-300"
                        )}
                      >
                        <TrendingUp size={11} />
                        {profit > 0 ? "+" : ""}₹{profit.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
