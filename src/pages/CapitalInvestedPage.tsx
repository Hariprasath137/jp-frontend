// src/pages/CapitalInvestedPage.tsx
import { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  IndianRupee,
  Calendar,
  Plus,
  Minus,
  Wallet,
  X,
  Edit,
  Trash2,
  Loader2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { StatsPageSkeleton } from "../components/Skeletons";
import ConfirmAlert from "../components/ConfirmAlert";
import { cn } from "../lib/utils";
import AnimatedNumber from "../components/AnimatedNumber";
import RegPlateBadge from "../components/RegPlateBadge";
import type { InvestmentEntry } from "../types";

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
  const [maintenance, setMaintenance] = useState<any[]>([]);
  const [investments, setInvestments] = useState<InvestmentEntry[]>([]);
  const [loadingBikes, setLoadingBikes] = useState(true);
  const [loadingMaint, setLoadingMaint] = useState(true);
  const [loadingInv, setLoadingInv] = useState(true);
  const loading = loadingBikes || loadingMaint || loadingInv;

  const months = getPastMonths();
  const [selectedMonth, setSelectedMonth] = useState(months[0].value);
  const [showHistory, setShowHistory] = useState(true);

  // Add / Edit Capital Fund Modal
  const [showFundModal, setShowFundModal] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [fundType, setFundType] = useState<"add" | "withdraw">("add");
  const [fundAmount, setFundAmount] = useState("");
  const [fundDate, setFundDate] = useState(new Date().toISOString().split("T")[0]);
  const [fundNote, setFundNote] = useState("");
  const [isSavingFund, setIsSavingFund] = useState(false);

  // Delete Confirm
  const [deleteTarget, setDeleteTarget] = useState<InvestmentEntry | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const unsubBikes = onSnapshot(collection(db, "bikes"), (snap) => {
      const data: any[] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setBikes(data);
      setLoadingBikes(false);
    });

    const unsubMaint = onSnapshot(collection(db, "maintenance"), (snap) => {
      const data: any[] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setMaintenance(data);
      setLoadingMaint(false);
    });

    const qInv = query(collection(db, "investments"), orderBy("date", "desc"));
    const unsubInv = onSnapshot(qInv, (snap) => {
      const data: InvestmentEntry[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<InvestmentEntry, "id">),
      }));
      data.sort((a, b) => {
        if (b.date !== a.date) return (b.date || "").localeCompare(a.date || "");
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
      setInvestments(data);
      setLoadingInv(false);
    });

    return () => {
      unsubBikes();
      unsubMaint();
      unsubInv();
    };
  }, []);

  // --- ALL-TIME INVESTMENT POOL & LIVE BALANCE ---
  const poolStats = useMemo(() => {
    let totalAdded = 0;
    let totalWithdrawn = 0;
    investments.forEach((entry) => {
      const amt = Number(entry.amount || 0);
      if (entry.type === "withdraw") totalWithdrawn += amt;
      else totalAdded += amt;
    });
    const netInvestmentFund = totalAdded - totalWithdrawn;

    let allBikeCosts = 0;
    let totalSalesReceived = 0;
    bikes.forEach((b) => {
      if (b.status === "returned") return;
      allBikeCosts +=
        Number(b.purchasePrice || 0) + Number(b.pendingChallan || 0) + getExpensesTotal(b);
      if (b.status === "sold") {
        totalSalesReceived += Number(b.soldPrice || 0);
      }
    });

    const allShopBills = maintenance.reduce((sum, m) => sum + Number(m.amount || 0), 0);

    // Real business cash/bank balance
    const currentBalance =
      netInvestmentFund + totalSalesReceived - allBikeCosts - allShopBills;

    return {
      totalAdded,
      totalWithdrawn,
      netInvestmentFund,
      totalSalesReceived,
      allBikeCosts,
      allShopBills,
      currentBalance,
    };
  }, [investments, bikes, maintenance]);

  // Monthly bike purchase stats
  const filteredBikes = bikes.filter(
    (b) => b.status !== "returned" && b.purchaseDate && b.purchaseDate.startsWith(selectedMonth)
  );

  const totalBuyPrice = filteredBikes.reduce((acc, b) => acc + Number(b.purchasePrice || 0), 0);
  const totalChallan = filteredBikes.reduce((acc, b) => acc + Number(b.pendingChallan || 0), 0);
  const totalExpense = filteredBikes.reduce((acc, b) => acc + getExpensesTotal(b), 0);
  const totalExtra = totalChallan + totalExpense;
  const totalInvested = totalBuyPrice + totalExtra;

  // --- FUND CRUD HANDLERS ---
  const openAddFundModal = (defaultType: "add" | "withdraw" = "add") => {
    setEditingEntryId(null);
    setFundType(defaultType);
    setFundAmount("");
    setFundDate(new Date().toISOString().split("T")[0]);
    setFundNote("");
    setShowFundModal(true);
  };

  const openEditFundModal = (entry: InvestmentEntry) => {
    setEditingEntryId(entry.id);
    setFundType(entry.type || "add");
    setFundAmount(String(entry.amount));
    setFundDate(entry.date);
    setFundNote(entry.note || "");
    setShowFundModal(true);
  };

  const handleSaveFund = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(fundAmount);
    if (!numeric || numeric <= 0) return;

    setIsSavingFund(true);
    try {
      const payload = {
        type: fundType,
        amount: numeric,
        date: fundDate,
        note: fundNote.trim(),
      };

      if (editingEntryId) {
        await updateDoc(doc(db, "investments", editingEntryId), payload);
      } else {
        await addDoc(collection(db, "investments"), {
          ...payload,
          createdAt: Date.now(),
        });
      }
      setShowFundModal(false);
    } catch (error) {
      console.error("Failed to save investment entry:", error);
      alert("Failed to save investment entry.");
    } finally {
      setIsSavingFund(false);
    }
  };

  const handleDeleteFund = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, "investments", deleteTarget.id));
      setDeleteTarget(null);
    } catch (error) {
      console.error("Failed to delete investment entry:", error);
      alert("Failed to delete entry.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="min-h-full flex flex-col pb-28">
      <header className="sticky top-0 z-20 bg-[#0b0d13]/90 backdrop-blur-xl border-b border-white/[0.07]">
        <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => navigate(-1)}
              className="w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-slate-300 flex items-center justify-center border border-white/10 cursor-pointer transition-all active:scale-90 shrink-0"
            >
              <ArrowLeft size={18} />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg font-bold text-white leading-tight truncate">
                Capital & Balance
              </h1>
              <p className="text-[10px] text-violet-400 font-bold uppercase tracking-[0.2em]">
                Investment Pool • Monthly Spend
              </p>
            </div>
          </div>

          <button
            onClick={() => openAddFundModal("add")}
            className="px-3 py-2 rounded-xl btn-copper text-[11px] font-display font-bold flex items-center gap-1 border-none cursor-pointer shrink-0"
          >
            <Plus size={14} strokeWidth={2.8} /> Add Fund
          </button>
        </div>
      </header>

      <div className="p-4">
        {loading ? (
          <StatsPageSkeleton />
        ) : (
          <div className="space-y-5">
            {/* 1. TOTAL INVESTMENT POOL & LIVE CURRENT BALANCE */}
            <div className="relative overflow-hidden rounded-[2rem] p-5.5 border border-orange-500/25 bg-gradient-to-br from-[#231914] via-[#171622] to-[#0f121a] shadow-2xl hero-shine animate-in zoom-in-95">
              <div className="absolute -top-12 -right-12 w-44 h-44 bg-orange-500/22 rounded-full blur-[60px] pointer-events-none" />
              <div className="absolute -bottom-12 -left-10 w-36 h-36 bg-emerald-500/18 rounded-full blur-[55px] pointer-events-none" />

              <div className="relative z-10 flex justify-between items-start gap-2 mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-orange-500/15 border border-orange-400/30 flex items-center justify-center">
                    <Wallet size={19} className="text-orange-400" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-orange-300 uppercase tracking-[0.2em]">
                      Current Balance
                    </p>
                    <p className="text-[10px] text-slate-400 font-medium">
                      Cash available in business
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => openAddFundModal("withdraw")}
                  className="px-2.5 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[10px] font-bold text-slate-300 flex items-center gap-1 cursor-pointer transition-all active:scale-95"
                >
                  <Minus size={11} className="text-rose-400" /> Withdraw
                </button>
              </div>

              <h2
                className={cn(
                  "relative z-10 font-display text-3xl font-bold flex items-center mb-4 tabular-nums",
                  poolStats.currentBalance >= 0 ? "text-white" : "text-rose-400"
                )}
              >
                {poolStats.currentBalance < 0 && <span className="mr-0.5">-</span>}
                <IndianRupee
                  size={24}
                  className={cn(
                    "mr-0.5",
                    poolStats.currentBalance >= 0 ? "text-emerald-400" : "text-rose-400"
                  )}
                />
                <AnimatedNumber value={Math.abs(poolStats.currentBalance)} duration={650} />
              </h2>

              {/* Exact Equation Breakdown */}
              <div className="relative z-10 grid grid-cols-2 gap-2 pt-3.5 border-t border-white/10 text-xs">
                <div className="bg-white/[0.04] rounded-2xl p-2.5 border border-white/[0.07]">
                  <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                    + Investment Fund
                  </p>
                  <p className="font-display text-sm font-bold text-orange-300 mt-1 tabular-nums">
                    ₹{poolStats.netInvestmentFund.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="bg-white/[0.04] rounded-2xl p-2.5 border border-white/[0.07]">
                  <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                    + Sales Collected
                  </p>
                  <p className="font-display text-sm font-bold text-emerald-300 mt-1 tabular-nums">
                    ₹{poolStats.totalSalesReceived.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="bg-white/[0.04] rounded-2xl p-2.5 border border-white/[0.07]">
                  <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                    − Bikes Spent
                  </p>
                  <p className="font-display text-sm font-bold text-violet-300 mt-1 tabular-nums">
                    ₹{poolStats.allBikeCosts.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="bg-white/[0.04] rounded-2xl p-2.5 border border-white/[0.07]">
                  <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                    − Shop Bills
                  </p>
                  <p className="font-display text-sm font-bold text-rose-300 mt-1 tabular-nums">
                    ₹{poolStats.allShopBills.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>

              {investments.length === 0 && (
                <button
                  onClick={() => openAddFundModal("add")}
                  className="relative z-10 mt-3.5 w-full py-2.5 rounded-xl bg-orange-500/15 hover:bg-orange-500/25 border border-orange-400/30 text-orange-300 text-xs font-bold cursor-pointer transition-all"
                >
                  Tap to add your Total Investment Amount →
                </button>
              )}
            </div>

            {/* 2. INVESTMENT FUND HISTORY (Collapsible) */}
            {investments.length > 0 && (
              <div className="moto-card rounded-2xl overflow-hidden">
                <button
                  onClick={() => setShowHistory((p) => !p)}
                  className="w-full px-4 py-3 flex items-center justify-between bg-transparent border-none cursor-pointer"
                >
                  <span className="font-bold text-slate-300 uppercase text-[10px] tracking-[0.2em]">
                    Capital Fund Entries ({investments.length})
                  </span>
                  {showHistory ? (
                    <ChevronUp size={16} className="text-slate-400" />
                  ) : (
                    <ChevronDown size={16} className="text-slate-400" />
                  )}
                </button>

                {showHistory && (
                  <div className="px-3 pb-3 space-y-2 border-t border-white/[0.06] pt-2.5">
                    {investments.map((entry) => {
                      const isWithdraw = entry.type === "withdraw";
                      return (
                        <div
                          key={entry.id}
                          className="p-3 rounded-xl bg-black/30 border border-white/[0.06] flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={cn(
                                "w-8 h-8 rounded-lg flex items-center justify-center border shrink-0",
                                isWithdraw
                                  ? "bg-rose-500/15 border-rose-500/25 text-rose-400"
                                  : "bg-emerald-500/15 border-emerald-400/25 text-emerald-400"
                              )}
                            >
                              {isWithdraw ? <Minus size={14} /> : <Plus size={14} />}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate">
                                {entry.note ||
                                  (isWithdraw ? "Capital Withdrawn" : "Capital Added")}
                              </p>
                              <p className="text-[10px] font-medium text-slate-400">
                                {new Date(entry.date).toLocaleDateString("en-GB")}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={cn(
                                "font-display text-sm font-bold tabular-nums mr-1",
                                isWithdraw ? "text-rose-400" : "text-emerald-400"
                              )}
                            >
                              {isWithdraw ? "-" : "+"}₹
                              {Number(entry.amount).toLocaleString("en-IN")}
                            </span>
                            <button
                              onClick={() => openEditFundModal(entry)}
                              className="w-7 h-7 rounded-lg bg-sky-500/12 border border-sky-400/20 text-sky-400 flex items-center justify-center cursor-pointer hover:bg-sky-500/20"
                              title="Edit"
                            >
                              <Edit size={12} />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(entry)}
                              className="w-7 h-7 rounded-lg bg-rose-500/12 border border-rose-400/20 text-rose-400 flex items-center justify-center cursor-pointer hover:bg-rose-500/20"
                              title="Delete"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 3. MONTHLY PURCHASE BREAKDOWN */}
            <div className="pt-1 space-y-3.5">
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

              <div className="relative overflow-hidden rounded-[1.75rem] p-5 border border-violet-400/25 bg-gradient-to-br from-[#1d1730] via-[#141422] to-[#0f121a] shadow-xl">
                <div className="absolute -top-10 -right-10 w-36 h-36 bg-violet-500/20 rounded-full blur-[50px] pointer-events-none" />
                <p className="relative z-10 text-[10px] font-bold text-violet-300 uppercase tracking-[0.2em] mb-1">
                  Spent in {months.find((m) => m.value === selectedMonth)?.label}
                </p>
                <h3 className="relative z-10 font-display text-2xl font-bold text-white flex items-center mb-3.5 tabular-nums">
                  <IndianRupee size={21} className="text-violet-400 mr-0.5" />
                  <AnimatedNumber value={totalInvested} duration={550} />
                </h3>

                <div className="relative z-10 grid grid-cols-2 gap-2.5 pt-3 border-t border-white/10 text-xs">
                  <div className="bg-white/[0.04] rounded-xl p-2.5 border border-white/[0.07]">
                    <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                      Bike Costs
                    </p>
                    <p className="font-display text-sm font-bold text-white flex items-center mt-0.5 tabular-nums">
                      <IndianRupee size={12} className="text-violet-300" />
                      {totalBuyPrice.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div className="bg-white/[0.04] rounded-xl p-2.5 border border-white/[0.07]">
                    <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                      Work + Challan
                    </p>
                    <p className="font-display text-sm font-bold text-rose-300 flex items-center mt-0.5 tabular-nums">
                      <IndianRupee size={12} />
                      {totalExtra.toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-bold text-slate-500 uppercase text-[10px] tracking-[0.22em] mb-3 pl-1">
                Purchased Bikes ({filteredBikes.length})
              </h3>
              <div className="space-y-3">
                {filteredBikes.length === 0 ? (
                  <div className="moto-card rounded-2xl text-center text-slate-400 py-10 text-sm font-semibold">
                    No bikes purchased this month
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

      {/* ADD / EDIT INVESTMENT FUND MODAL */}
      {showFundModal &&
        createPortal(
          <div
            onClick={() => setShowFundModal(false)}
            className="fixed inset-0 z-[999] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[365px] moto-card rounded-[2rem] p-5 shadow-[0_32px_90px_rgba(0,0,0,0.95)] space-y-4 animate-in zoom-in-95 duration-200"
            >
              <div className="flex justify-between items-center">
                <h3 className="font-display text-lg font-bold text-white">
                  {editingEntryId
                    ? "Edit Investment Entry"
                    : fundType === "add"
                    ? "Add Investment Amount"
                    : "Withdraw Capital"}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowFundModal(false)}
                  className="w-8 h-8 bg-white/[0.07] hover:bg-white/[0.14] rounded-full flex items-center justify-center text-slate-300 border border-white/10 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Add / Withdraw Switcher */}
              <div className="grid grid-cols-2 gap-1.5 bg-black/40 p-1 rounded-2xl border border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => setFundType("add")}
                  className={cn(
                    "py-2 rounded-xl text-xs font-bold border-none cursor-pointer transition-all flex items-center justify-center gap-1",
                    fundType === "add"
                      ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-[#090a0e]"
                      : "bg-transparent text-slate-400 hover:text-white"
                  )}
                >
                  <Plus size={13} strokeWidth={3} /> Add Capital
                </button>
                <button
                  type="button"
                  onClick={() => setFundType("withdraw")}
                  className={cn(
                    "py-2 rounded-xl text-xs font-bold border-none cursor-pointer transition-all flex items-center justify-center gap-1",
                    fundType === "withdraw"
                      ? "bg-gradient-to-r from-rose-500 to-red-500 text-white"
                      : "bg-transparent text-slate-400 hover:text-white"
                  )}
                >
                  <Minus size={13} strokeWidth={3} /> Withdraw
                </button>
              </div>

              <form onSubmit={handleSaveFund} className="space-y-3.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1.5">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    autoFocus
                    value={fundAmount}
                    onChange={(e) => setFundAmount(e.target.value)}
                    placeholder="e.g. 500000"
                    className="w-full px-4 py-3 rounded-xl moto-input font-display text-2xl font-bold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1.5">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={fundDate}
                    onChange={(e) => setFundDate(e.target.value)}
                    className="w-full px-3.5 py-3 rounded-xl moto-input text-sm font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1.5">
                    Note (Optional)
                  </label>
                  <input
                    type="text"
                    value={fundNote}
                    onChange={(e) => setFundNote(e.target.value)}
                    placeholder={
                      fundType === "add"
                        ? "e.g. Initial capital, Partner top-up..."
                        : "e.g. Personal withdrawal..."
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl moto-input text-sm font-medium"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSavingFund}
                  className="w-full py-3.5 rounded-2xl btn-copper font-display font-bold text-sm flex justify-center items-center gap-2 border-none cursor-pointer"
                >
                  {isSavingFund ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : editingEntryId ? (
                    "Update Entry"
                  ) : fundType === "add" ? (
                    "Save Investment"
                  ) : (
                    "Record Withdrawal"
                  )}
                </button>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* DELETE CONFIRM */}
      {deleteTarget &&
        createPortal(
          <div className="fixed inset-0 z-[999]">
            <ConfirmAlert
              isOpen={!!deleteTarget}
              title="Delete Fund Entry"
              message={`Remove ₹${Number(deleteTarget.amount || 0).toLocaleString(
                "en-IN"
              )} (${deleteTarget.note || deleteTarget.type})?`}
              confirmText="Delete"
              isDanger={true}
              isLoading={isDeleting}
              icon={<Trash2 size={26} />}
              onConfirm={handleDeleteFund}
              onCancel={() => setDeleteTarget(null)}
            />
          </div>,
          document.body
        )}
    </div>
  );
}
