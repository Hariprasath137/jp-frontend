// src/pages/BikesInStockPage.tsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, IndianRupee, Clock, AlertCircle } from "lucide-react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase/config";
import { StatsPageSkeleton } from "../components/Skeletons";
import { cn, getBikeExpensesTotal, getBikeTotalCost } from "../lib/utils";
import AnimatedNumber from "../components/AnimatedNumber";
import RegPlateBadge from "../components/RegPlateBadge";
import { useScrollRestore } from "../hooks/useScrollRestore";

export default function BikesInStockPage() {
  const navigate = useNavigate();
  const [bikes, setBikes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "bikes"), where("status", "==", "in-stock"));
    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setBikes(data);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const { highlightId, saveScrollPosition } = useScrollRestore(
    "jp_instock_scroll",
    "in-stock",
    !loading
  );

  const totalValue = bikes.reduce((acc, b) => acc + getBikeTotalCost(b), 0);

  return (
    <div className="min-h-full flex flex-col pb-28">
      <header className="sticky top-0 z-20 flex items-center gap-3 px-4 py-3.5 bg-[#0b0d13]/90 backdrop-blur-xl border-b border-white/[0.07]">
        <button
          onClick={() => navigate(-1)}
          className="w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-slate-300 flex items-center justify-center border border-white/10 cursor-pointer transition-all active:scale-90"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="font-display text-lg font-bold text-white leading-tight">
            Live Inventory Stock
          </h1>
          <p className="text-[10px] text-orange-400 font-bold uppercase tracking-[0.2em]">
            Capital Held in Unsold Bikes
          </p>
        </div>
      </header>

      {loading ? (
        <StatsPageSkeleton />
      ) : (
        <div className="p-4 space-y-5">
          {/* Hero Value Card */}
          <div className="relative overflow-hidden rounded-[2rem] p-5.5 border border-orange-500/25 bg-gradient-to-br from-[#231914] via-[#17161c] to-[#0f121a] shadow-2xl hero-shine animate-in zoom-in-95">
            <div className="absolute -top-12 -right-12 w-40 h-40 bg-orange-500/25 rounded-full blur-[55px] pointer-events-none" />
            <p className="relative z-10 text-[10px] font-bold text-orange-300 uppercase tracking-[0.2em] mb-1.5">
              Total Value in Stock
            </p>
            <h2 className="relative z-10 font-display text-3xl font-bold text-white flex items-center tabular-nums">
              <IndianRupee size={25} className="text-orange-400 mr-0.5" />
              <AnimatedNumber value={totalValue} duration={650} />
            </h2>
            <p className="relative z-10 text-xs text-slate-400 font-medium mt-2">
              {bikes.length} unsold {bikes.length === 1 ? "motorcycle" : "motorcycles"} currently on floor
            </p>
          </div>

          <div>
            <h3 className="font-bold text-slate-500 uppercase text-[10px] tracking-[0.22em] mb-3 pl-1">
              Unsold Bikes ({bikes.length})
            </h3>
            <div className="space-y-3">
              {bikes.length === 0 ? (
                <div className="moto-card rounded-2xl text-center text-slate-400 py-12 text-sm font-semibold">
                  No bikes in stock. Everything is sold!
                </div>
              ) : (
                bikes.map((bike, idx) => {
                  const daysInStock = Math.ceil(
                    Math.abs(new Date().getTime() - new Date(bike.purchaseDate).getTime()) /
                      (1000 * 60 * 60 * 24)
                  );
                  const isAging = daysInStock > 30;

                  return (
                    <div
                      key={bike.id}
                      data-scroll-item={bike.id}
                      style={{ ["--i" as string]: Math.min(idx, 10) }}
                      onClick={() => {
                        if (bike.id) saveScrollPosition(bike.id);
                        navigate(`/bike/${bike.id}`);
                      }}
                      className={cn(
                        "animate-stagger moto-card-interactive p-4 rounded-2xl cursor-pointer space-y-3",
                        highlightId === bike.id &&
                          "ring-2 ring-orange-400/80 border-orange-400/50 shadow-[0_0_24px_-4px_rgba(249,115,22,0.5)]"
                      )}
                    >
                      <div className="flex justify-between items-start gap-3">
                        <div className="min-w-0 space-y-1.5">
                          <h4 className="font-display font-bold text-white text-[15px] truncate">
                            {bike.make} {bike.model}
                          </h4>
                          <RegPlateBadge regNo={bike.regNo} size="sm" />
                        </div>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 font-bold px-2.5 py-1 rounded-full text-[10px] border shrink-0 tabular-nums",
                            isAging
                              ? "bg-rose-500/15 border-rose-500/30 text-rose-300"
                              : "bg-orange-500/15 border-orange-500/30 text-orange-300"
                          )}
                        >
                          {isAging ? <AlertCircle size={11} /> : <Clock size={11} />}
                          {daysInStock} Days
                        </span>
                      </div>

                      <div className="text-xs text-slate-400 space-y-1.5 pt-2.5 border-t border-white/[0.06] tabular-nums">
                        <p className="flex justify-between">
                          <span>Purchase Price</span>
                          <span className="text-slate-200 font-semibold">
                            ₹{Number(bike.purchasePrice || 0).toLocaleString("en-IN")}
                          </span>
                        </p>
                        <p className="flex justify-between">
                          <span>Expenses Done</span>
                          <span className="text-rose-400 font-semibold">
                            ₹{getBikeExpensesTotal(bike).toLocaleString("en-IN")}
                          </span>
                        </p>
                        <p className="flex justify-between items-center border-t border-dashed border-white/10 pt-2 mt-1.5">
                          <span className="font-bold text-slate-300">Total Invested</span>
                          <span className="font-display text-sm font-bold text-orange-400">
                            ₹{getBikeTotalCost(bike).toLocaleString("en-IN")}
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
  );
}
