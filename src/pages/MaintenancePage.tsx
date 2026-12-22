// src/pages/MaintenancePage.tsx
import { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  IndianRupee,
  Calendar,
  Trash2,
  Edit,
  X,
  Zap,
  Home,
  Users,
  Droplets,
  Megaphone,
  Wrench,
  Receipt,
  Loader2,
  Tag,
  Filter,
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
  setDoc,
  arrayUnion,
  arrayRemove,
} from "firebase/firestore";
import { db } from "../firebase/config";
import ConfirmAlert from "../components/ConfirmAlert";
import type { MaintenanceCategory, MaintenanceExpense } from "../types";
import { cn } from "../lib/utils";
import { StatsPageSkeleton } from "../components/Skeletons";
import AnimatedNumber from "../components/AnimatedNumber";

const DEFAULT_CATEGORIES: {
  name: string;
  icon: any;
  bg: string;
  text: string;
  border: string;
}[] = [
  { name: "Rent", icon: Home, bg: "bg-violet-500/15", text: "text-violet-300", border: "border-violet-400/25" },
  { name: "Electricity", icon: Zap, bg: "bg-amber-500/15", text: "text-amber-300", border: "border-amber-400/25" },
  { name: "Salary", icon: Users, bg: "bg-sky-500/15", text: "text-sky-300", border: "border-sky-400/25" },
  { name: "Water", icon: Droplets, bg: "bg-cyan-500/15", text: "text-cyan-300", border: "border-cyan-400/25" },
  { name: "Marketing", icon: Megaphone, bg: "bg-pink-500/15", text: "text-pink-300", border: "border-pink-400/25" },
  { name: "Maintenance", icon: Wrench, bg: "bg-orange-500/15", text: "text-orange-300", border: "border-orange-400/25" },
];

const DEFAULT_CATEGORY_NAMES = DEFAULT_CATEGORIES.map((c) => c.name);

const getCategoryMeta = (cat: string) => {
  const found = DEFAULT_CATEGORIES.find(
    (c) => c.name.toLowerCase() === cat.toLowerCase()
  );
  if (found) return found;
  return {
    name: cat,
    icon: Tag,
    bg: "bg-indigo-500/15",
    text: "text-indigo-300",
    border: "border-indigo-400/25",
  };
};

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
        month: "short",
        year: "numeric",
      }),
    }));
};

export default function MaintenancePage() {
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState<MaintenanceExpense[]>([]);
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const currentMonth = `${new Date().getFullYear()}-${String(
    new Date().getMonth() + 1
  ).padStart(2, "0")}`;

  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);
  const [categoryFilter, setCategoryFilter] = useState<string>("All");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [category, setCategory] = useState<MaintenanceCategory>("Rent");
  const [customCategoryInput, setCustomCategoryInput] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [notes, setNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const [deleteItem, setDeleteItem] = useState<MaintenanceExpense | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const q = query(collection(db, "maintenance"), orderBy("date", "desc"));
    const unsubBills = onSnapshot(q, (snap) => {
      const data: MaintenanceExpense[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<MaintenanceExpense, "id">),
      }));
      setExpenses(data);
      setLoading(false);
    });

    const catDocRef = doc(db, "settings", "maintenance_categories");
    const unsubCats = onSnapshot(catDocRef, (snap) => {
      if (snap.exists()) {
        const items = snap.data()?.items;
        if (Array.isArray(items)) {
          setCustomCategories(items.filter((x) => typeof x === "string" && x.trim()));
        }
      }
    });

    return () => {
      unsubBills();
      unsubCats();
    };
  }, []);

  const allSelectableCategories = useMemo(() => {
    const seen = new Set(DEFAULT_CATEGORY_NAMES.map((c) => c.toLowerCase()));
    const extras: string[] = [];

    const addUnique = (name: string) => {
      const trimmed = name.trim();
      if (!trimmed || trimmed.toLowerCase() === "other") return;
      if (!seen.has(trimmed.toLowerCase())) {
        seen.add(trimmed.toLowerCase());
        extras.push(trimmed);
      }
    };

    customCategories.forEach(addUnique);
    expenses.forEach((e) => e.category && addUnique(e.category));

    return [...DEFAULT_CATEGORY_NAMES, ...extras];
  }, [customCategories, expenses]);

  const months = useMemo(
    () => getPastMonths(expenses.map((e) => e.date)),
    [expenses]
  );

  const filteredExpenses = useMemo(() => {
    return expenses.filter((item) => {
      const matchMonth =
        selectedMonth === "all" || (item.date && item.date.startsWith(selectedMonth));
      const matchCategory = categoryFilter === "All" || item.category === categoryFilter;
      return matchMonth && matchCategory;
    });
  }, [expenses, selectedMonth, categoryFilter]);

  const totalAmount = useMemo(
    () => filteredExpenses.reduce((sum, item) => sum + Number(item.amount || 0), 0),
    [filteredExpenses]
  );

  const categoryBreakdown = useMemo(() => {
    const monthItems = expenses.filter(
      (item) => selectedMonth === "all" || (item.date && item.date.startsWith(selectedMonth))
    );
    const map: Record<string, number> = {};
    monthItems.forEach((item) => {
      map[item.category] = (map[item.category] || 0) + Number(item.amount || 0);
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [expenses, selectedMonth]);

  const openAddModal = () => {
    setEditingId(null);
    setCategory("Rent");
    setCustomCategoryInput("");
    setTitle("");
    setAmount("");
    setDate(new Date().toISOString().split("T")[0]);
    setNotes("");
    setShowModal(true);
  };

  const openEditModal = (item: MaintenanceExpense) => {
    setEditingId(item.id);
    setCategory(item.category);
    setCustomCategoryInput("");
    setTitle(item.title);
    setAmount(String(item.amount));
    setDate(item.date);
    setNotes(item.notes || "");
    setShowModal(true);
  };

  const handleRemoveCustomCategory = async (catName: string) => {
    try {
      await updateDoc(doc(db, "settings", "maintenance_categories"), {
        items: arrayRemove(catName),
      });
      if (category === catName) setCategory("Rent");
      if (categoryFilter === catName) setCategoryFilter("All");
    } catch (error) {
      console.error("Failed to remove custom category:", error);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount) return;

    let finalCategory = String(category);
    if (category === "Other") {
      const cleaned = customCategoryInput.trim();
      if (!cleaned) {
        alert("Please enter a category name.");
        return;
      }
      finalCategory = cleaned;
    }

    setIsSaving(true);
    try {
      const alreadyExists = DEFAULT_CATEGORY_NAMES.some(
        (c) => c.toLowerCase() === finalCategory.toLowerCase()
      );
      if (category === "Other" && !alreadyExists) {
        await setDoc(
          doc(db, "settings", "maintenance_categories"),
          { items: arrayUnion(finalCategory) },
          { merge: true }
        );
      }

      const payload = {
        category: finalCategory,
        title: title.trim() || finalCategory,
        amount: Number(amount),
        date,
        notes: notes.trim(),
      };

      if (editingId) {
        await updateDoc(doc(db, "maintenance", editingId), payload);
      } else {
        await addDoc(collection(db, "maintenance"), {
          ...payload,
          createdAt: Date.now(),
        });
      }

      setShowModal(false);
      setCustomCategoryInput("");
    } catch (error) {
      alert("Failed to save maintenance expense.");
      console.error(error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, "maintenance", deleteItem.id));
      setDeleteItem(null);
    } catch (error) {
      alert("Failed to delete expense.");
    } finally {
      setIsDeleting(false);
    }
  };

  const selectedMonthLabel =
    selectedMonth === "all"
      ? "All Time"
      : months.find((m) => m.value === selectedMonth)?.label || selectedMonth;

  return (
    <div className="w-full min-h-full flex flex-col pb-28 overflow-x-hidden no-scrollbar">
      {/* Sticky Header */}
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
                Shop Maintenance
              </h1>
              <p className="text-[10px] text-rose-400 font-bold uppercase tracking-[0.2em]">
                EB • Rent • Salary • Bills
              </p>
            </div>
          </div>

          <button
            onClick={openAddModal}
            className="w-9 h-9 btn-copper rounded-xl flex items-center justify-center border-none cursor-pointer"
            title="Add Maintenance Expense"
          >
            <Plus size={19} strokeWidth={2.8} />
          </button>
        </div>

        <div className="px-4 pb-3.5 grid grid-cols-2 gap-2">
          <div className="relative">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="appearance-none w-full pl-9 pr-3 py-2.5 moto-input rounded-xl text-xs font-bold text-slate-200 cursor-pointer truncate"
            >
              <option value="all">All Time</option>
              {months.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            <Calendar
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-rose-400 pointer-events-none"
            />
          </div>

          <div className="relative">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="appearance-none w-full pl-9 pr-3 py-2.5 moto-input rounded-xl text-xs font-bold text-slate-200 cursor-pointer truncate"
            >
              <option value="All">All Categories</option>
              {allSelectableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <Filter
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-orange-400 pointer-events-none"
            />
          </div>
        </div>
      </div>

      {/* Main Content */}
      {loading ? (
        <StatsPageSkeleton />
      ) : (
        <div className="p-4 space-y-5">
          {/* Hero Summary Card */}
          <div className="relative overflow-hidden rounded-[2rem] p-5.5 text-white border border-rose-500/25 bg-gradient-to-br from-[#2a141d] via-[#1c1319] to-[#0f121a] shadow-2xl hero-shine animate-in zoom-in-95">
            <div className="absolute -top-12 -right-12 w-40 h-40 bg-rose-500/25 rounded-full blur-[55px] pointer-events-none" />
            <p className="relative z-10 text-rose-300 text-[10px] font-bold uppercase tracking-[0.22em] mb-1.5">
              Maintenance • {selectedMonthLabel}
            </p>
            <h2 className="relative z-10 font-display text-3xl font-bold flex items-center tracking-tight tabular-nums">
              <IndianRupee size={25} className="mr-0.5 text-rose-400" />
              <AnimatedNumber value={totalAmount} duration={650} />
            </h2>
            <p className="relative z-10 text-xs font-medium text-slate-400 mt-1">
              {filteredExpenses.length}{" "}
              {filteredExpenses.length === 1 ? "bill recorded" : "bills recorded"}
            </p>

            {categoryBreakdown.length > 0 && (
              <div className="relative z-10 flex flex-wrap gap-1.5 mt-4 pt-4 border-t border-white/10">
                {categoryBreakdown.map(([catName, catAmt]) => (
                  <div
                    key={catName}
                    className="bg-white/[0.06] border border-white/10 px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1.5 tabular-nums"
                  >
                    <span className="text-rose-200/80">{catName}:</span>
                    <span className="text-white">₹{catAmt.toLocaleString("en-IN")}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Expense List */}
          <div>
            <div className="flex justify-between items-center mb-3 pl-1">
              <h3 className="font-bold text-slate-500 uppercase text-[10px] tracking-[0.22em]">
                Expense Entries ({filteredExpenses.length})
              </h3>
              <button
                onClick={openAddModal}
                className="text-xs font-bold text-rose-300 bg-rose-500/15 hover:bg-rose-500/25 px-3 py-1.5 rounded-xl border border-rose-500/25 cursor-pointer flex items-center gap-1 transition-all active:scale-95"
              >
                <Plus size={13} /> Add Bill
              </button>
            </div>

            {loading ? (
              <div className="flex justify-center py-16">
                <Loader2 size={28} className="animate-spin text-orange-400" />
              </div>
            ) : filteredExpenses.length === 0 ? (
              <div className="moto-card rounded-3xl p-10 text-center">
                <Receipt size={38} className="mx-auto text-slate-700 mb-3" />
                <p className="font-display font-bold text-slate-300 text-sm">
                  No maintenance expenses found
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Tap + to add Rent, EB Bill, Salary or Shop Expenses.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredExpenses.map((item, idx) => {
                  const meta = getCategoryMeta(item.category);
                  const IconComp = meta.icon;

                  return (
                    <div
                      key={item.id}
                      style={{ ["--i" as string]: Math.min(idx, 10) }}
                      className="animate-stagger moto-card p-3.5 rounded-2xl flex items-center justify-between gap-2.5 hover:border-white/15 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={cn(
                            "w-11 h-11 rounded-xl border flex items-center justify-center shrink-0",
                            meta.bg,
                            meta.text,
                            meta.border
                          )}
                        >
                          <IconComp size={19} />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-display font-bold text-white text-sm truncate">
                            {item.title}
                          </h4>
                          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            <span
                              className={cn(
                                "text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md border",
                                meta.bg,
                                meta.text,
                                meta.border
                              )}
                            >
                              {item.category}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-400">
                              {new Date(item.date).toLocaleDateString("en-GB")}
                            </span>
                          </div>
                          {item.notes && (
                            <p className="text-[11px] text-slate-500 mt-1 truncate">
                              {item.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-display font-bold text-white text-sm flex items-center mr-1 tabular-nums">
                          <IndianRupee size={12} className="text-slate-400" />
                          {Number(item.amount).toLocaleString("en-IN")}
                        </span>
                        <button
                          onClick={() => openEditModal(item)}
                          className="w-8 h-8 rounded-lg bg-sky-500/12 border border-sky-400/20 text-sky-400 flex items-center justify-center cursor-pointer hover:bg-sky-500/20 transition-all active:scale-90"
                          title="Edit"
                        >
                          <Edit size={13} />
                        </button>
                        <button
                          onClick={() => setDeleteItem(item)}
                          className="w-8 h-8 rounded-lg bg-rose-500/12 border border-rose-400/20 text-rose-400 flex items-center justify-center cursor-pointer hover:bg-rose-500/20 transition-all active:scale-90"
                          title="Delete"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ADD / EDIT MAINTENANCE MODAL */}
      {showModal &&
        createPortal(
          <div
            onClick={() => setShowModal(false)}
            className="fixed inset-0 z-[999] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[380px] moto-card rounded-[2rem] shadow-[0_32px_90px_rgba(0,0,0,0.95)] overflow-hidden flex flex-col max-h-[86dvh] animate-in zoom-in-95 duration-200"
            >
              <div className="px-5 pt-5 pb-3.5 border-b border-white/[0.08] flex justify-between items-center shrink-0">
                <h2 className="font-display text-lg font-bold text-white">
                  {editingId ? "Edit Maintenance Bill" : "Add Maintenance Bill"}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="w-8 h-8 bg-white/[0.07] hover:bg-white/[0.14] rounded-full flex items-center justify-center text-slate-300 border border-white/10 cursor-pointer transition-colors"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-5 overflow-y-auto no-scrollbar">
                <form id="maintenanceForm" onSubmit={handleSave} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-2">
                      Category
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {allSelectableCategories.map((catName) => {
                        const meta = getCategoryMeta(catName);
                        const IconComp = meta.icon;
                        const active = category === catName;
                        const isSavedCustom = customCategories.includes(catName);

                        return (
                          <div key={catName} className="relative">
                            <button
                              type="button"
                              onClick={() => {
                                setCategory(catName);
                                setCustomCategoryInput("");
                              }}
                              className={cn(
                                "w-full p-2.5 rounded-xl border text-[11px] font-bold flex flex-col items-center gap-1 cursor-pointer transition-all active:scale-95",
                                active
                                  ? "btn-copper border-orange-400/50"
                                  : "bg-white/[0.04] text-slate-300 border-white/10 hover:bg-white/[0.08]"
                              )}
                            >
                              <IconComp size={15} />
                              <span className="truncate w-full text-center">{catName}</span>
                            </button>

                            {isSavedCustom && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveCustomCategory(catName);
                                }}
                                title={`Remove ${catName}`}
                                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center border-2 border-[#141720] cursor-pointer shadow-sm"
                              >
                                <X size={10} />
                              </button>
                            )}
                          </div>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => setCategory("Other")}
                        className={cn(
                          "w-full p-2.5 rounded-xl border text-[11px] font-bold flex flex-col items-center gap-1 cursor-pointer transition-all active:scale-95",
                          category === "Other"
                            ? "btn-copper border-orange-400/50"
                            : "bg-white/[0.03] text-slate-400 border-dashed border-white/20 hover:bg-white/[0.07]"
                        )}
                      >
                        <Plus size={15} />
                        <span>Other</span>
                      </button>
                    </div>
                  </div>

                  {category === "Other" && (
                    <div className="p-3.5 rounded-2xl bg-orange-500/[0.08] border border-orange-500/25 space-y-1.5 animate-in fade-in duration-150">
                      <label className="block text-[10px] font-bold text-orange-300 uppercase tracking-[0.18em]">
                        New Category Name (Auto-Saves)
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={customCategoryInput}
                        onChange={(e) => setCustomCategoryInput(e.target.value)}
                        placeholder="e.g. Internet, Tea, Security..."
                        className="w-full px-3.5 py-2.5 rounded-xl moto-input text-sm font-bold"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1.5">
                      Title / Description
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. November Shop Rent, EB Bill..."
                      className="w-full px-4 py-3 rounded-xl moto-input text-sm font-semibold"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1.5">
                        Amount (₹)
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="₹"
                        className="w-full px-4 py-3 rounded-xl moto-input font-display text-lg font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1.5">
                        Date
                      </label>
                      <input
                        type="date"
                        required
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full px-3 py-3 rounded-xl moto-input text-sm font-semibold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1.5">
                      Notes (Optional)
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Paid via GPay / Cash..."
                      className="w-full px-4 py-3 rounded-xl moto-input text-sm font-medium"
                    />
                  </div>
                </form>
              </div>

              <div className="px-5 py-4 border-t border-white/[0.08] shrink-0">
                <button
                  form="maintenanceForm"
                  type="submit"
                  disabled={isSaving}
                  className="w-full py-3.5 rounded-2xl btn-copper font-display font-bold text-sm flex justify-center items-center gap-2 border-none cursor-pointer"
                >
                  {isSaving ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : editingId ? (
                    "Update Bill"
                  ) : (
                    "Save Bill"
                  )}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* DELETE CONFIRM ALERT */}
      {deleteItem &&
        createPortal(
          <div className="fixed inset-0 z-[999]">
            <ConfirmAlert
              isOpen={!!deleteItem}
              title="Delete Maintenance Bill"
              message={`Remove "${deleteItem?.title}" (₹${Number(
                deleteItem?.amount || 0
              ).toLocaleString("en-IN")})?`}
              confirmText="Delete"
              isDanger={true}
              isLoading={isDeleting}
              icon={<Trash2 size={26} />}
              onConfirm={handleDelete}
              onCancel={() => setDeleteItem(null)}
            />
          </div>,
          document.body
        )}
    </div>
  );
}
