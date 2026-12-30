// src/pages/Inventory.tsx
import { useEffect, useState, useMemo } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import {
  Bike as BikeIcon,
  Search,
  IndianRupee,
  Calendar,
  ArrowLeft,
  ArrowUpDown,
  Gauge,
  ChevronRight,
  UserCheck,
  Banknote,
  Landmark,
} from "lucide-react";
import { getBikes } from "../services/bikeService";
import type { Bike } from "../types";
import {
  cn,
  formatOwnership,
  getBikeTotalCost,
  sortBikes,
  type BikeSortOption,
} from "../lib/utils";
import { BikeListSkeleton } from "../components/Skeletons";
import RegPlateBadge from "../components/RegPlateBadge";
import { useScrollRestore } from "../hooks/useScrollRestore";

type StatusFilter = "all" | "in-stock" | "sold";

const VALID_STATUSES: StatusFilter[] = ["all", "in-stock", "sold"];
const VALID_SORTS: BikeSortOption[] = [
  "date-desc",
  "date-asc",
  "price-desc",
  "price-asc",
  "name-asc",
  "name-desc",
];

export default function Inventory() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [bikes, setBikes] = useState<Bike[]>([]);
  const [loading, setLoading] = useState(true);

  // Read filters from URL search params so opening/editing a bike and coming back preserves the exact tab
  const rawStatus = searchParams.get("status") as StatusFilter | null;
  const statusFilter: StatusFilter =
    rawStatus && VALID_STATUSES.includes(rawStatus) ? rawStatus : "all";

  const monthFilter = searchParams.get("month") || "all";

  const rawSort = searchParams.get("sort") as BikeSortOption | null;
  const sortBy: BikeSortOption =
    rawSort && VALID_SORTS.includes(rawSort) ? rawSort : "date-desc";

  const search = searchParams.get("q") || "";

  const updateFilter = (key: string, value: string, defaultValue: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === defaultValue) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    const fetchInventory = async () => {
      try {
        const data = await getBikes();
        setBikes(data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchInventory();
  }, []);

  const { highlightId, saveScrollPosition } = useScrollRestore(
    "jp_inventory_scroll",
    searchParams.toString(),
    !loading
  );

  const availableMonths = useMemo(() => {
    const months = new Set(bikes.map((b) => b.purchaseDate.substring(0, 7)));
    return Array.from(months).sort().reverse();
  }, [bikes]);

  const filteredBikes = useMemo(() => {
    const filtered = bikes.filter((bike) => {
      if (bike.status === "returned") return false;

      const matchSearch =
        bike.make.toLowerCase().includes(search.toLowerCase()) ||
        bike.model.toLowerCase().includes(search.toLowerCase()) ||
        bike.regNo.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === "all" || bike.status === statusFilter;
      const matchMonth = monthFilter === "all" || bike.purchaseDate.startsWith(monthFilter);
      return matchSearch && matchStatus && matchMonth;
    });

    return sortBikes(filtered, sortBy);
  }, [bikes, search, statusFilter, monthFilter, sortBy]);

  return (
    <div className="min-h-full pb-28">
      {/* Sticky Glass Control Deck */}
      <div className="sticky top-0 z-20 bg-[#0b0d13]/90 backdrop-blur-xl border-b border-white/[0.07]">
        {/* Header (Center dock button handles adding bikes) */}
        <div className="px-4 pt-3.5 pb-3 flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-slate-300 flex items-center justify-center border border-white/10 cursor-pointer transition-all active:scale-90"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="font-display text-lg font-bold text-white leading-tight">
              Inventory
            </h1>
            <p className="text-[10px] text-orange-400 font-bold uppercase tracking-[0.2em] tabular-nums">
              {filteredBikes.length} {filteredBikes.length === 1 ? "Bike" : "Bikes"} Listed
            </p>
          </div>
        </div>

        {/* Search, Month & Sort Controls */}
        <div className="px-4 pb-3 space-y-2">
          <div className="relative">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
            />
            <input
              type="text"
              placeholder="Search make, model, reg no..."
              value={search}
              onChange={(e) => updateFilter("q", e.target.value, "")}
              className="w-full pl-9 pr-4 py-2.5 moto-input rounded-xl text-sm font-medium"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="relative">
              <select
                value={monthFilter}
                onChange={(e) => updateFilter("month", e.target.value, "all")}
                className="appearance-none w-full pl-9 pr-3 py-2.5 moto-input rounded-xl text-xs font-bold text-slate-200 cursor-pointer truncate"
              >
                <option value="all">All Time</option>
                {availableMonths.map((m) => (
                  <option key={m} value={m}>
                    {new Date(m + "-01").toLocaleDateString("en-US", {
                      month: "short",
                      year: "numeric",
                    })}
                  </option>
                ))}
              </select>
              <Calendar
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-orange-400 pointer-events-none"
              />
            </div>

            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => updateFilter("sort", e.target.value, "date-desc")}
                className="appearance-none w-full pl-9 pr-3 py-2.5 moto-input rounded-xl text-xs font-bold text-slate-200 cursor-pointer truncate"
              >
                <option value="date-desc">Date: Latest</option>
                <option value="date-asc">Date: Oldest</option>
                <option value="price-desc">Price: High → Low</option>
                <option value="price-asc">Price: Low → High</option>
                <option value="name-asc">Name: A → Z</option>
                <option value="name-desc">Name: Z → A</option>
              </select>
              <ArrowUpDown
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-sky-400 pointer-events-none"
              />
            </div>
          </div>
        </div>

        {/* Status Segmented Tabs */}
        <div className="px-4 pb-3">
          <div className="flex gap-1.5 p-1 rounded-2xl bg-black/40 border border-white/[0.06]">
            {[
              { id: "all", label: "All Bikes" },
              { id: "in-stock", label: "In Stock" },
              { id: "sold", label: "Sold" },
            ].map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => updateFilter("status", tab.id, "all")}
                  className={cn(
                    "flex-1 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider whitespace-nowrap transition-all duration-200 border-none cursor-pointer",
                    active
                      ? "bg-gradient-to-r from-orange-500 to-amber-500 text-[#090a0e] shadow-md shadow-orange-500/25"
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

      {/* Bike List */}
      <div className="p-4">
        {loading ? (
          <BikeListSkeleton />
        ) : filteredBikes.length === 0 ? (
          <div className="moto-card rounded-3xl text-center py-16 px-6 space-y-2">
            <BikeIcon size={38} className="mx-auto text-slate-700 mb-2" />
            <p className="font-display font-bold text-slate-300 text-base">
              No bikes found
            </p>
            <p className="text-xs text-slate-500">
              Try changing your search or status filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5">
            {filteredBikes.map((bike, idx) => {
              const ownerLabel = formatOwnership(bike.ownershipCount);
              const mode = bike.status === "sold" ? bike.saleMode : bike.purchaseMode;

              return (
                <Link
                  to={`/bike/${bike.id}`}
                  key={bike.id}
                  data-scroll-item={bike.id}
                  onClick={() => bike.id && saveScrollPosition(bike.id)}
                  style={{ ["--i" as string]: Math.min(idx, 10) }}
                  className={cn(
                    "animate-stagger moto-card-interactive p-3 rounded-[1.35rem] flex gap-3.5 cursor-pointer no-underline group",
                    highlightId === bike.id &&
                      "ring-2 ring-orange-400/80 border-orange-400/50 shadow-[0_0_24px_-4px_rgba(249,115,22,0.5)]"
                  )}
                >
                  {/* Thumbnail */}
                  <div className="w-[104px] h-[104px] rounded-2xl bg-[#0e1017] overflow-hidden shrink-0 relative border border-white/10">
                    {bike.images?.[0] ? (
                      <img
                        src={bike.images[0]}
                        className="w-full h-full object-cover pointer-events-none select-none transition-transform duration-500 group-hover:scale-105"
                        alt={bike.model}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <BikeIcon className="text-slate-700" size={26} />
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/70 to-transparent pointer-events-none" />
                    {bike.status === "sold" ? (
                      <div className="absolute inset-0 bg-black/50 backdrop-blur-[1px] flex items-center justify-center pointer-events-none">
                        <span className="text-emerald-300 font-display font-bold uppercase tracking-[0.18em] text-[10px] bg-emerald-950/85 border border-emerald-400/40 px-2.5 py-1 rounded-full shadow-lg">
                          SOLD
                        </span>
                      </div>
                    ) : (
                      <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/65 backdrop-blur-md text-[8px] font-bold uppercase tracking-wider text-orange-300 border border-orange-400/30">
                        <span className="w-1 h-1 rounded-full bg-orange-400 animate-pulse" />
                        Stock
                      </span>
                    )}
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0 py-0.5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-1.5">
                        <h3 className="font-display text-[15px] font-bold text-white truncate leading-snug">
                          {bike.make} {bike.model}
                        </h3>
                        <ChevronRight
                          size={15}
                          className="text-slate-600 group-hover:text-orange-400 group-hover:translate-x-0.5 transition-all shrink-0 mt-0.5"
                        />
                      </div>
                      <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                        <RegPlateBadge regNo={bike.regNo} size="sm" />
                        <span className="text-[10px] font-bold text-slate-400 bg-white/[0.06] px-1.5 py-0.5 rounded-md border border-white/[0.06]">
                          {bike.year}
                        </span>
                      </div>
                      {(ownerLabel || mode) && (
                        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                          {ownerLabel && (
                            <span className="inline-flex items-center gap-1 text-[9px] font-bold text-sky-300 bg-sky-500/12 border border-sky-400/25 px-1.5 py-0.5 rounded-md">
                              <UserCheck size={9} /> {ownerLabel}
                            </span>
                          )}
                          {mode && (
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-md border uppercase tracking-wider",
                                mode === "cash"
                                  ? "bg-emerald-500/12 border-emerald-400/25 text-emerald-300"
                                  : "bg-violet-500/12 border-violet-400/25 text-violet-300"
                              )}
                            >
                              {mode === "cash" ? (
                                <Banknote size={9} />
                              ) : (
                                <Landmark size={9} />
                              )}
                              {mode}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex justify-between items-center pt-2 mt-1.5 border-t border-white/[0.06]">
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 font-semibold tabular-nums">
                        <Gauge size={12} className="text-slate-500" />
                        {bike.kmDriven.toLocaleString("en-IN")} km
                      </span>
                      <p
                        className={cn(
                          "font-display text-base font-bold flex items-center tabular-nums leading-none",
                          bike.status === "sold" ? "text-slate-400" : "text-emerald-400"
                        )}
                      >
                        <IndianRupee size={13} className="mr-0.5 opacity-80" />
                        {getBikeTotalCost(bike).toLocaleString("en-IN")}
                      </p>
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
