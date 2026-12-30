// src/pages/Dashboard.tsx
import { useNavigate } from "react-router-dom";
import {
  TrendingUp,
  Wallet,
  Bike,
  IndianRupee,
  ArrowUpRight,
  Eye,
  EyeOff,
  BarChart3,
  Receipt,
  ChevronRight,
  Gauge,
} from "lucide-react";
import { useEffect, useState } from "react";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { db } from "../firebase/config";
import { cn } from "../lib/utils";
import { DashboardSkeleton } from "../components/Skeletons";
import AnimatedNumber from "../components/AnimatedNumber";
import RegPlateBadge from "../components/RegPlateBadge";

const getExpensesTotal = (b: any) =>
  Array.isArray(b.expenses)
    ? b.expenses.reduce((sum: number, exp: any) => sum + Number(exp.amount || 0), 0)
    : Number(b.expense || 0);

export default function Dashboard() {
  const navigate = useNavigate();

  const [bikeStats, setBikeStats] = useState({
    grossProfit: 0,
    totalSales: 0,
    soldCount: 0,
    capital: 0,
    stock: 0,
  });
  const [maintStats, setMaintStats] = useState({
    totalMaintenance: 0,
    thisMonthMaintenance: 0,
  });
  const [investmentFund, setInvestmentFund] = useState(0);
  const [recentBikes, setRecentBikes] = useState<any[]>([]);

  // Privacy toggles (default hidden)
  const [showNetProfit, setShowNetProfit] = useState(false);
  const [showGrossProfit, setShowGrossProfit] = useState(false);
  const [loadingBikes, setLoadingBikes] = useState(true);
  const [loadingMaint, setLoadingMaint] = useState(true);
  const [loadingInv, setLoadingInv] = useState(true);

  useEffect(() => {
    // 1. Bikes real-time listener
    const qBikes = query(collection(db, "bikes"), orderBy("createdAt", "desc"));
    const unsubBikes = onSnapshot(qBikes, (snap) => {
      let grossProfit = 0;
      let totalSales = 0;
      let soldCount = 0;
      let capital = 0;
      let stockCount = 0;
      const bikesList: any[] = [];

      snap.docs.forEach((docSnap, index) => {
        const b = docSnap.data();
        const purchase = Number(b.purchasePrice || 0);
        const challan = Number(b.pendingChallan || 0);
        const expenses = getExpensesTotal(b);
        const totalCost = purchase + challan + expenses;
        const sold = Number(b.soldPrice || 0);

        if (b.status === "sold") {
          grossProfit += sold - totalCost;
          totalSales += sold;
          soldCount++;
          capital += totalCost;
        } else if (b.status === "in-stock") {
          stockCount++;
          capital += totalCost;
        }

        if (index < 5) {
          bikesList.push({ id: docSnap.id, ...b });
        }
      });

      setBikeStats({ grossProfit, totalSales, soldCount, capital, stock: stockCount });
      setRecentBikes(bikesList);
      setLoadingBikes(false);
    });

    // 2. Shop Maintenance real-time listener
    const currentMonth = `${new Date().getFullYear()}-${String(
      new Date().getMonth() + 1
    ).padStart(2, "0")}`;

    const unsubMaint = onSnapshot(collection(db, "maintenance"), (snap) => {
      let totalMaintenance = 0;
      let thisMonthMaintenance = 0;

      snap.docs.forEach((docSnap) => {
        const m = docSnap.data();
        const amt = Number(m.amount || 0);
        totalMaintenance += amt;
        if (m.date && String(m.date).startsWith(currentMonth)) {
          thisMonthMaintenance += amt;
        }
      });

      setMaintStats({ totalMaintenance, thisMonthMaintenance });
      setLoadingMaint(false);
    });

    // 3. Capital Investments real-time listener
    const unsubInv = onSnapshot(collection(db, "investments"), (snap) => {
      let total = 0;
      snap.docs.forEach((docSnap) => {
        const entry = docSnap.data();
        const amt = Number(entry.amount || 0);
        if (entry.type === "withdraw") total -= amt;
        else total += amt;
      });
      setInvestmentFund(total);
      setLoadingInv(false);
    });

    return () => {
      unsubBikes();
      unsubMaint();
      unsubInv();
    };
  }, []);

  const netProfit = bikeStats.grossProfit - maintStats.totalMaintenance;
  const currentBalance =
    investmentFund + bikeStats.totalSales - bikeStats.capital - maintStats.totalMaintenance;

  if (loadingBikes || loadingMaint || loadingInv) return <DashboardSkeleton />;

  return (
    <div className="p-4 pb-28 min-h-full space-y-4">
      {/* Header Row */}
      <div className="pt-1 pb-1 flex justify-between items-end animate-stagger" style={{ ["--i" as string]: 0 }}>
        <div>
          <p className="text-[10px] font-bold text-orange-400 uppercase tracking-[0.24em] mb-1">
            Showroom Overview
          </p>
          <h1 className="font-display text-2xl font-bold text-white tracking-tight leading-none">
            Business Pulse
          </h1>
        </div>
        <div className="px-2.5 py-1.5 rounded-full bg-white/[0.05] border border-white/10 flex items-center gap-1.5 text-[10px] font-bold text-slate-300">
          <Gauge size={12} className="text-orange-400" />
          {bikeStats.soldCount} Sold
        </div>
      </div>

      {/* 1. HERO NET PROFIT CARD (Obsidian + Copper/Emerald Glow) */}
      <div
        onClick={() => navigate("/net-profit")}
        style={{ ["--i" as string]: 1 }}
        className="animate-stagger relative rounded-[2rem] p-5.5 text-white cursor-pointer overflow-hidden hero-shine active:scale-[0.98] transition-transform duration-200 border border-orange-500/25 bg-gradient-to-br from-[#1b1f2c] via-[#131620] to-[#0f1119] shadow-[0_24px_50px_-16px_rgba(0,0,0,0.9),0_0_0_1px_rgba(255,255,255,0.04)_inset]"
      >
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-orange-500/25 rounded-full blur-[60px] animate-float-glow pointer-events-none" />
        <div className="absolute -bottom-14 -left-10 w-44 h-44 bg-emerald-500/20 rounded-full blur-[60px] pointer-events-none" />

        <div className="relative z-10 flex justify-between items-start mb-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-emerald-500/15 backdrop-blur-md rounded-2xl border border-emerald-400/25 flex items-center justify-center shadow-inner">
              <TrendingUp size={21} className="text-emerald-400" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                Total Net Profit
              </p>
              <p className="text-[11px] text-emerald-400/90 font-semibold mt-0.5">
                After all shop bills
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowNetProfit((prev) => !prev);
              }}
              className="w-9 h-9 bg-white/[0.08] hover:bg-white/[0.15] backdrop-blur-md rounded-xl border border-white/10 text-slate-200 flex items-center justify-center cursor-pointer transition-all active:scale-90"
              title={showNetProfit ? "Hide Net Profit" : "Show Net Profit"}
            >
              {showNetProfit ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
            <div className="w-9 h-9 rounded-xl bg-white/[0.05] border border-white/8 flex items-center justify-center text-slate-400">
              <ArrowUpRight size={17} />
            </div>
          </div>
        </div>

        <div className="relative z-10">
          <h2 className="font-display text-[2.2rem] font-bold flex items-center tracking-tight leading-none tabular-nums">
            <IndianRupee size={27} className="mr-1 text-orange-400 shrink-0" />
            <span
              className={cn(
                "transition-all duration-300",
                showNetProfit ? "blur-0 opacity-100" : "tracking-widest text-slate-300/90"
              )}
            >
              {showNetProfit ? <AnimatedNumber value={netProfit} duration={600} /> : "••••••"}
            </span>
          </h2>
        </div>

        {/* Animated Equalizer / Performance Bars */}
        <div className="relative z-10 flex items-end gap-1.5 h-11 mt-5 pt-2 border-t border-white/[0.06]">
          {[32, 52, 40, 72, 56, 86, 68, 100].map((height, i) => (
            <div
              key={i}
              style={{ height: `${height}%`, ["--i" as string]: i }}
              className={cn(
                "flex-1 rounded-t-md animate-bar-grow",
                i === 7
                  ? "bg-gradient-to-t from-orange-500/40 via-orange-400 to-amber-300 shadow-[0_0_12px_rgba(249,115,22,0.45)]"
                  : "bg-gradient-to-t from-emerald-500/15 to-emerald-400/75"
              )}
            />
          ))}
        </div>
      </div>

      {/* 2. TOTAL GROSS CARD */}
      <div
        onClick={() => navigate("/total-gross")}
        style={{ ["--i" as string]: 2 }}
        className="animate-stagger relative rounded-[1.85rem] p-5 text-white cursor-pointer overflow-hidden active:scale-[0.98] transition-all duration-200 border border-sky-400/20 bg-gradient-to-br from-[#122036] via-[#131b2c] to-[#111521] shadow-xl hover:border-sky-400/40"
      >
        <div className="absolute -top-10 -right-10 w-36 h-36 bg-sky-500/20 rounded-full blur-[50px] pointer-events-none" />

        <div className="relative z-10 flex justify-between items-start mb-3.5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-sky-500/15 rounded-xl border border-sky-400/25 flex items-center justify-center">
              <BarChart3 size={19} className="text-sky-400" />
            </div>
            <div>
              <p className="text-sky-200 text-xs font-bold uppercase tracking-wider">
                Total Gross Profit
              </p>
              <p className="text-[11px] text-slate-400 font-medium tabular-nums mt-0.5">
                Sales ₹{bikeStats.totalSales.toLocaleString("en-IN")} • {bikeStats.soldCount} Bikes
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowGrossProfit((prev) => !prev);
            }}
            className="w-8 h-8 bg-white/[0.08] hover:bg-white/[0.15] rounded-xl border border-white/10 text-sky-200 flex items-center justify-center cursor-pointer transition-all active:scale-90"
            title={showGrossProfit ? "Hide Total Gross" : "Show Total Gross"}
          >
            {showGrossProfit ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>

        <div className="relative z-10 flex justify-between items-end gap-2">
          <h3 className="font-display text-[1.75rem] font-bold flex items-center tracking-tight tabular-nums leading-none">
            <IndianRupee size={22} className="mr-0.5 text-sky-400 shrink-0" />
            {showGrossProfit ? (
              <AnimatedNumber value={bikeStats.grossProfit} duration={550} />
            ) : (
              <span className="tracking-widest text-slate-300/90">••••••</span>
            )}
          </h3>
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-300 bg-sky-500/15 border border-sky-400/25 px-2.5 py-1 rounded-full shrink-0">
            Report <ChevronRight size={12} />
          </span>
        </div>
      </div>

      {/* 3. BENTO STAT GRID (Capital & Live Stock) */}
      <div className="grid grid-cols-2 gap-3.5">
        <div
          onClick={() => navigate("/capital")}
          style={{ ["--i" as string]: 3 }}
          className="animate-stagger moto-card-interactive p-4.5 rounded-[1.75rem] cursor-pointer relative overflow-hidden"
        >
          <div className="flex justify-between items-start mb-4">
            <div className="w-10 h-10 bg-violet-500/15 border border-violet-400/25 rounded-2xl flex items-center justify-center">
              <Wallet size={19} className="text-violet-400" />
            </div>
            <ArrowUpRight size={15} className="text-slate-500" />
          </div>
          <p className="text-slate-400 font-bold text-[10px] uppercase tracking-[0.18em] mb-1">
            {investmentFund > 0 ? "Cash Balance" : "Invested"}
          </p>
          <h3
            className={cn(
              "font-display text-lg font-bold flex items-center tabular-nums leading-tight",
              investmentFund > 0 && currentBalance < 0 ? "text-rose-400" : "text-white"
            )}
          >
            {investmentFund > 0 && currentBalance < 0 && <span className="mr-0.5">-</span>}
            <IndianRupee size={15} className="text-violet-400 mr-0.5 shrink-0" />
            <AnimatedNumber
              value={investmentFund > 0 ? Math.abs(currentBalance) : bikeStats.capital}
              duration={650}
            />
          </h3>
          {investmentFund > 0 && (
            <p className="text-[9px] font-semibold text-violet-300/80 mt-1 tabular-nums truncate">
              Fund: ₹{investmentFund.toLocaleString("en-IN")}
            </p>
          )}
        </div>

        <div
          onClick={() => navigate("/stock-details")}
          style={{ ["--i" as string]: 4 }}
          className="animate-stagger moto-card-interactive p-4.5 rounded-[1.75rem] cursor-pointer relative overflow-hidden"
        >
          <div className="flex justify-between items-start mb-4">
            <div className="w-10 h-10 bg-orange-500/15 border border-orange-400/25 rounded-2xl flex items-center justify-center">
              <Bike size={19} className="text-orange-400" />
            </div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-500/25 text-[9px] font-bold text-emerald-400 uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live
            </span>
          </div>
          <p className="text-slate-400 font-bold text-[10px] uppercase tracking-[0.18em] mb-1">
            In Stock
          </p>
          <h3 className="font-display text-lg font-bold text-white tabular-nums leading-tight">
            <AnimatedNumber value={bikeStats.stock} duration={500} />{" "}
            <span className="text-xs text-slate-400 font-sans font-semibold">Bikes</span>
          </h3>
        </div>
      </div>

      {/* 4. SHOP MAINTENANCE QUICK BAR */}
      <div
        onClick={() => navigate("/maintenance")}
        style={{ ["--i" as string]: 5 }}
        className="animate-stagger moto-card-interactive p-3.5 rounded-2xl flex items-center justify-between gap-2 cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 bg-rose-500/15 border border-rose-500/25 rounded-xl text-rose-400 flex items-center justify-center shrink-0">
            <Receipt size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">Shop Maintenance</p>
            <p className="text-[11px] font-medium text-slate-400 tabular-nums truncate mt-0.5">
              This month: ₹{maintStats.thisMonthMaintenance.toLocaleString("en-IN")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[11px] font-bold text-rose-300 bg-rose-500/15 border border-rose-500/25 px-2.5 py-1 rounded-lg tabular-nums">
            ₹{maintStats.totalMaintenance.toLocaleString("en-IN")}
          </span>
          <ChevronRight size={15} className="text-slate-500" />
        </div>
      </div>

      {/* 5. RECENT ADDITIONS */}
      <div className="pt-3">
        <div className="flex justify-between items-center mb-3.5">
          <div>
            <h2 className="font-display text-base font-bold text-white tracking-tight">
              Recent Showroom Arrivals
            </h2>
          </div>
          <button
            onClick={() => navigate("/inventory")}
            className="text-xs font-bold text-orange-400 hover:text-orange-300 bg-transparent border-none cursor-pointer flex items-center gap-0.5 transition-colors"
          >
            See All <ChevronRight size={14} />
          </button>
        </div>

        <div className="space-y-2.5">
          {recentBikes.length === 0 ? (
            <div className="moto-card rounded-2xl py-10 text-center text-slate-500 text-sm font-semibold">
              No bikes added yet.
            </div>
          ) : (
            recentBikes.map((bike, idx) => {
              const totalCost =
                Number(bike.purchasePrice || 0) +
                Number(bike.pendingChallan || 0) +
                getExpensesTotal(bike);

              return (
                <div
                  key={bike.id}
                  style={{ ["--i" as string]: idx + 6 }}
                  onClick={() => navigate(`/bike/${bike.id}`)}
                  className="animate-stagger moto-card-interactive p-3 rounded-2xl flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Framed Bike Photo */}
                    <div className="w-14 h-14 rounded-xl bg-[#0e1017] flex items-center justify-center border border-white/10 shrink-0 overflow-hidden relative">
                      {bike.images?.[0] ? (
                        <img
                          src={bike.images[0]}
                          alt={`${bike.make} ${bike.model}`}
                          className="w-full h-full object-cover pointer-events-none select-none"
                        />
                      ) : (
                        <Bike size={21} className="text-slate-600" />
                      )}
                    </div>

                    <div className="min-w-0 space-y-1.5">
                      <h4 className="font-display font-bold text-white text-sm leading-tight truncate">
                        {bike.make} {bike.model}
                      </h4>
                      <RegPlateBadge regNo={bike.regNo} size="sm" />
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border",
                        bike.status === "sold"
                          ? "bg-emerald-500/12 border-emerald-500/30 text-emerald-400"
                          : bike.status === "returned"
                          ? "bg-slate-500/15 border-slate-500/30 text-slate-400"
                          : "bg-orange-500/12 border-orange-500/30 text-orange-400"
                      )}
                    >
                      {bike.status === "in-stock" && (
                        <span className="w-1 h-1 rounded-full bg-orange-400 animate-pulse" />
                      )}
                      {bike.status.replace("-", " ")}
                    </span>
                    <p className="font-display text-sm font-bold text-white flex items-center tabular-nums">
                      <IndianRupee size={12} className="text-slate-400" />
                      {totalCost.toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
