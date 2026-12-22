// src/pages/TotalGrossPage.tsx
import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  IndianRupee,
  Calendar,
  Bike as BikeIcon,
  Receipt,
  TrendingUp,
  Plus,
  Loader2,
  ChevronRight,
} from "lucide-react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase/config";
import type { MaintenanceExpense } from "../types";
import { cn } from "../lib/utils";
import { StatsPageSkeleton } from "../components/Skeletons";
import AnimatedNumber from "../components/AnimatedNumber";
import RegPlateBadge from "../components/RegPlateBadge";

const getBikeExpensesTotal = (b: any) =>
  Array.isArray(b.expenses)
    ? b.expenses.reduce((sum: number, exp: any) => sum + Number(exp.amount || 0), 0)
    : Number(b.expense || 0);

const getPastMonths = (extraDates: string[] = []) => {
  const monthSet = new Set<string>();
  const d = new Date();
  for (let i = 0; i < 12; i++) {
    monthSet.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    d.setMonth(d.getMonth() - 1);
  }
  extraDates.forEach((dt) => {
    if (dt && dt.length >= 7) monthSet.add(dt.substring(0, 7));
  });

  return Array.from(monthSet)
    .sort()
    .reverse()
    .map((value) => ({
      value,
      label: new Date(`${value}-01`).toLocaleDateString("en-GB", {
        month: "long",
        year: "numeric",
      }),
    }));
};

export default function TotalGrossPage() {
  const navigate = useNavigate();
  const [soldBikes, setSoldBikes] = useState<any[]>([]);
  const [maintenanceList, setMaintenanceList] = useState<MaintenanceExpense[]>([]);
  const [loadingBikes, setLoadingBikes] = useState(true);
  const [loadingMaint, setLoadingMaint] = useState(true);
  const loading = loadingBikes || loadingMaint;

  const currentMonth = `${new Date().getFullYear()}-${String(
    new Date().getMonth() + 1
  ).padStart(2, "0")}`;

  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);
  const [activeTab, setActiveTab] = useState<"all" | "bikes" | "maintenance">("all");

  useEffect(() => {
    const qBikes = query(collection(db, "bikes"), where("status", "==", "sold"));
    const unsubBikes = onSnapshot(qBikes, (snap) => {
      const data: any[] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      data.sort(
        (a, b) => new Date(b.soldDate || 0).getTime() - new Date(a.soldDate || 0).getTime()
      );
      setSoldBikes(data);
      console.log(setMaintenanceList);
      setLoadingBikes(false);
    });

    const unsubMaint = onSnapshot(collection(db, "maintenance"), (snap) => {
      const data: MaintenanceExpense[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<MaintenanceExpense, "id">),
      }));
      data.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
      setLoadingMaint(false);
    });

    return () => {
      unsubBikes();
      unsubMaint();
    };
  }, []);

  const months = useMemo(() => {
    const dates = [
      ...soldBikes.map((b) => b.soldDate || ""),
      ...maintenanceList.map((m) => m.date || ""),
    ];
    return getPastMonths(dates);
  }, [soldBikes, maintenanceList]);

  const filteredBikes = useMemo(() => {
    if (selectedMonth === "all") return soldBikes;
    return soldBikes.filter((b) => b.soldDate && b.soldDate.startsWith(selectedMonth));
  }, [soldBikes, selectedMonth]);

  const filteredMaintenance = useMemo(() => {
    if (selectedMonth === "all") return maintenanceList;
    return maintenanceList.filter((m) => m.date && m.date.startsWith(selectedMonth));
  }, [maintenanceList, selectedMonth]);

  const stats = useMemo(() => {
    let totalSold = 0;
    let totalPurchase = 0;
    let totalChallan = 0;
    let totalBikeWorkExp = 0;

    filteredBikes.forEach((b) => {
      totalSold += Number(b.soldPrice || 0);
      totalPurchase += Number(b.purchasePrice || 0);
      totalChallan += Number(b.pendingChallan || 0);
      totalBikeWorkExp += getBikeExpensesTotal(b);
    });

    const totalBikeCost = totalPurchase + totalChallan + totalBikeWorkExp;
    const grossProfit = totalSold - totalBikeCost;
    const totalMaintenance = filteredMaintenance.reduce(
      (sum, m) => sum + Number(m.amount || 0),
      0
    );
    const totalAllExpenses = totalBikeWorkExp + totalChallan + totalMaintenance;
    const netProfit = grossProfit - totalMaintenance;

    return {
      soldCount: filteredBikes.length,
      totalSold,
      totalPurchase,
      totalBikeCost,
      totalBikeExtra: totalBikeWorkExp + totalChallan,
      grossProfit,
      totalMaintenance,
      totalAllExpenses,
      netProfit,
    };
  }, [filteredBikes, filteredMaintenance]);

  const selectedMonthLabel =
    selectedMonth === "all"
      ? "All Time"
      : months.find((m) => m.value === selectedMonth)?.label || selectedMonth;

  return (
    <div className="min-h-full flex flex-col pb-28">
      {/* Sticky Header */}
      <div className="sticky top-0 z-20 bg-[#0b0d13]/90 backdrop-blur-xl border-b border-white/[0.07]">
        <div className="px-4 pt-3.5 pb-3 flex justify-between items-center gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => navigate(-1)}
              className="w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-slate-300 flex items-center justify-center border border-white/10 cursor-pointer transition-all active:scale-90 shrink-0"
            >
              <ArrowLeft size={18} />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg font-bold text-white leading-tight truncate">
                Total Gross Summary
              </h1>
              <p className="text-[10px] text-sky-400 font-bold uppercase tracking-[0.2em]">
                Sales • Expenses • Profit
              </p>
            </div>
          </div>

          <button
            onClick={() => navigate("/maintenance")}
            className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-bold border border-rose-500/25 cursor-pointer flex items-center gap-1 shrink-0 transition-all active:scale-95"
          >
            <Plus size={13} /> Bills
          </button>
        </div>

        <div className="px-4 pb-3.5">
          <div className="relative">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="appearance-none w-full pl-10 pr-4 py-2.5 moto-input rounded-xl text-xs font-bold text-slate-200 cursor-pointer"
            >
              <option value="all">All Time Summary</option>
              {months.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            <Calendar
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sky-400 pointer-events-none"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <StatsPageSkeleton />
      ) : (
        <div className="p-4 space-y-5">
          {/* MASTER FINANCIAL BREAKDOWN CARD */}
          <div className="relative overflow-hidden rounded-[2rem] p-5.5 text-white border border-sky-400/25 bg-gradient-to-br from-[#112038] via-[#131724] to-[#0f1118] shadow-2xl hero-shine animate-in zoom-in-95">
            <div className="absolute -top-12 -right-12 w-44 h-44 bg-sky-500/25 rounded-full blur-[60px] pointer-events-none" />
            <div className="absolute -bottom-12 -left-12 w-40 h-40 bg-emerald-500/18 rounded-full blur-[60px] pointer-events-none" />

            <div className="relative z-10 flex justify-between items-start gap-2 mb-3.5">
              <div>
                <p className="text-sky-300 text-[10px] font-bold uppercase tracking-[0.22em]">
                  {selectedMonthLabel}
                </p>
                <p className="text-slate-400 text-[11px] font-medium mt-0.5">
                  Gross Revenue (Total Sold)
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-white/[0.08] border border-white/12 text-[10px] font-bold text-sky-200 shrink-0 tabular-nums">
                {stats.soldCount} {stats.soldCount === 1 ? "Bike Sold" : "Bikes Sold"}
              </span>
            </div>

            <h2 className="relative z-10 font-display text-3xl font-bold flex items-center tracking-tight mb-5 tabular-nums">
              <IndianRupee size={25} className="mr-0.5 text-sky-400" />
              <AnimatedNumber value={stats.totalSold} duration={650} />
            </h2>

            <div className="relative z-10 grid grid-cols-2 gap-2.5 pt-4 border-t border-white/10 text-xs">
              <div className="bg-white/[0.04] rounded-2xl p-3 border border-white/[0.07]">
                <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                  Bike Cost
                </p>
                <p className="font-display text-sm font-bold text-white flex items-center mt-1 tabular-nums">
                  <IndianRupee size={12} className="text-slate-400" />
                  {stats.totalBikeCost.toLocaleString("en-IN")}
                </p>
              </div>

              <div className="bg-white/[0.04] rounded-2xl p-3 border border-white/[0.07]">
                <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                  Gross Profit
                </p>
                <p
                  className={cn(
                    "font-display text-sm font-bold flex items-center mt-1 tabular-nums",
                    stats.grossProfit >= 0 ? "text-emerald-400" : "text-rose-400"
                  )}
                >
                  {stats.grossProfit >= 0 ? "+" : ""}
                  <IndianRupee size={12} />
                  {stats.grossProfit.toLocaleString("en-IN")}
                </p>
              </div>

              <div className="bg-white/[0.04] rounded-2xl p-3 border border-white/[0.07]">
                <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                  Total Expenses
                </p>
                <p className="font-display text-sm font-bold text-rose-400 flex items-center mt-1 tabular-nums">
                  <IndianRupee size={12} />
                  {stats.totalAllExpenses.toLocaleString("en-IN")}
                </p>
                <p className="text-[9px] text-slate-500 mt-0.5 tabular-nums">
                  Bike ₹{stats.totalBikeExtra.toLocaleString("en-IN")} • Shop ₹
                  {stats.totalMaintenance.toLocaleString("en-IN")}
                </p>
              </div>

              <div className="bg-emerald-500/12 rounded-2xl p-3 border border-emerald-400/30">
                <p className="text-emerald-300 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                  <TrendingUp size={11} /> Final Net
                </p>
                <p
                  className={cn(
                    "font-display text-base font-bold flex items-center mt-1 tabular-nums",
                    stats.netProfit >= 0 ? "text-emerald-300" : "text-rose-300"
                  )}
                >
                  {stats.netProfit >= 0 ? "+" : ""}
                  <IndianRupee size={13} />
                  {stats.netProfit.toLocaleString("en-IN")}
                </p>
              </div>
            </div>
          </div>

          {/* LIST VIEW FILTER TABS */}
          <div className="flex gap-1.5 bg-black/40 p-1 rounded-2xl border border-white/[0.07]">
            {[
              { key: "all", label: `All (${filteredBikes.length + filteredMaintenance.length})` },
              { key: "bikes", label: `Bikes (${filteredBikes.length})` },
              { key: "maintenance", label: `Bills (${filteredMaintenance.length})` },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={cn(
                  "flex-1 py-2 rounded-xl text-[11px] font-bold transition-all duration-200 border-none cursor-pointer",
                  activeTab === tab.key
                    ? "bg-gradient-to-r from-orange-500 to-amber-500 text-[#090a0e] shadow-md shadow-orange-500/20"
                    : "bg-transparent text-slate-400 hover:text-white"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="flex justify-center py-14">
              <Loader2 size={28} className="animate-spin text-orange-400" />
            </div>
          ) : (
            <div className="space-y-6">
              {/* SECTION 1: SOLD BIKES LIST */}
              {(activeTab === "all" || activeTab === "bikes") && (
                <div>
                  <h3 className="font-bold text-slate-500 uppercase text-[10px] tracking-[0.22em] mb-3 pl-1 flex items-center gap-1.5">
                    <BikeIcon size={13} className="text-sky-400" /> Sold Bikes ({filteredBikes.length})
                  </h3>

                  {filteredBikes.length === 0 ? (
                    <div className="moto-card rounded-2xl p-6 text-center text-xs font-semibold text-slate-500">
                      No bikes sold in {selectedMonthLabel}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredBikes.map((bike, idx) => {
                        const purchase = Number(bike.purchasePrice || 0);
                        const challan = Number(bike.pendingChallan || 0);
                        const bikeExp = getBikeExpensesTotal(bike);
                        const sold = Number(bike.soldPrice || 0);
                        const profit = sold - (purchase + challan + bikeExp);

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
                                <div className="flex items-center gap-2 flex-wrap">
                                  <RegPlateBadge regNo={bike.regNo} size="sm" />
                                  {bike.soldDate && (
                                    <span className="text-[10px] font-semibold text-slate-400">
                                      {new Date(bike.soldDate).toLocaleDateString("en-GB")}
                                    </span>
                                  )}
                                </div>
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

                            <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-dashed border-white/10 text-[11px] tabular-nums">
                              <div>
                                <p className="text-slate-500 text-[9px] font-bold uppercase tracking-wider">
                                  Buy Price
                                </p>
                                <p className="font-bold text-slate-200 mt-0.5">
                                  ₹{purchase.toLocaleString("en-IN")}
                                </p>
                              </div>
                              <div>
                                <p className="text-slate-500 text-[9px] font-bold uppercase tracking-wider">
                                  Bike Exp
                                </p>
                                <p className="font-bold text-rose-400 mt-0.5">
                                  ₹{(bikeExp + challan).toLocaleString("en-IN")}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="text-slate-500 text-[9px] font-bold uppercase tracking-wider">
                                  Sold For
                                </p>
                                <p className="font-display font-bold text-white mt-0.5">
                                  ₹{sold.toLocaleString("en-IN")}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* SECTION 2: SHOP MAINTENANCE LIST */}
              {(activeTab === "all" || activeTab === "maintenance") && (
                <div>
                  <div className="flex justify-between items-center mb-3 pl-1">
                    <h3 className="font-bold text-slate-500 uppercase text-[10px] tracking-[0.22em] flex items-center gap-1.5">
                      <Receipt size={13} className="text-rose-400" /> Shop Maintenance (
                      {filteredMaintenance.length})
                    </h3>
                    <button
                      onClick={() => navigate("/maintenance")}
                      className="text-xs font-bold text-orange-400 hover:text-orange-300 bg-transparent border-none cursor-pointer flex items-center gap-0.5"
                    >
                      Manage <ChevronRight size={13} />
                    </button>
                  </div>

                  {filteredMaintenance.length === 0 ? (
                    <div className="moto-card rounded-2xl p-6 text-center text-xs font-semibold text-slate-500">
                      No shop maintenance bills in {selectedMonthLabel}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {filteredMaintenance.map((m, idx) => (
                        <div
                          key={m.id}
                          style={{ ["--i" as string]: Math.min(idx, 10) }}
                          onClick={() => navigate("/maintenance")}
                          className="animate-stagger moto-card-interactive p-3.5 rounded-2xl flex justify-between items-center cursor-pointer"
                        >
                          <div>
                            <h4 className="font-display font-bold text-white text-sm">
                              {m.title}
                            </h4>
                            <p className="text-[11px] font-medium text-slate-400 mt-0.5">
                              {m.category} • {new Date(m.date).toLocaleDateString("en-GB")}
                            </p>
                          </div>
                          <span className="font-display font-bold text-rose-400 text-sm flex items-center tabular-nums">
                            -<IndianRupee size={12} />
                            {Number(m.amount).toLocaleString("en-IN")}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
