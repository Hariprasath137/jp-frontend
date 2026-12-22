// src/pages/ReturnedBikesPage.tsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Undo2, Bike, Calendar } from "lucide-react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase/config";
import { BikeListSkeleton } from "../components/Skeletons";
import RegPlateBadge from "../components/RegPlateBadge";

export default function ReturnedBikesPage() {
  const navigate = useNavigate();
  const [bikes, setBikes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "bikes"), where("status", "==", "returned"));
    const unsub = onSnapshot(q, (snap) => {
      const data: any[] = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      data.sort(
        (a, b) =>
          new Date(b.returnedDate || 0).getTime() - new Date(a.returnedDate || 0).getTime()
      );
      setBikes(data);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  return (
    <div className="min-h-full flex flex-col pb-28">
      <header className="sticky top-0 z-20 flex items-center justify-between px-4 py-3.5 bg-[#0b0d13]/90 backdrop-blur-xl border-b border-white/[0.07]">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-slate-300 flex items-center justify-center border border-white/10 cursor-pointer transition-all active:scale-90"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="font-display text-lg font-bold text-white leading-tight">
              Returned Vehicles
            </h1>
            <p className="text-[10px] text-amber-400 font-bold uppercase tracking-[0.2em] tabular-nums">
              {bikes.length} Archived
            </p>
          </div>
        </div>
      </header>

      <div className="p-4 space-y-3">
        {loading ? (
          <BikeListSkeleton count={4} />
        ) : bikes.length === 0 ? (
          <div className="moto-card rounded-3xl flex flex-col items-center justify-center py-16 text-slate-500">
            <Undo2 size={40} className="mb-3 text-slate-700" />
            <p className="font-display font-bold text-slate-300">No returned bikes found.</p>
          </div>
        ) : (
          bikes.map((bike, idx) => (
            <div
              key={bike.id}
              style={{ ["--i" as string]: Math.min(idx, 10) }}
              onClick={() => navigate(`/bike/${bike.id}`)}
              className="animate-stagger moto-card-interactive p-4 rounded-2xl cursor-pointer space-y-3"
            >
              <div className="flex justify-between items-start gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 bg-white/[0.05] border border-white/10 rounded-xl flex items-center justify-center shrink-0">
                    <Bike size={19} className="text-amber-400" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h4 className="font-display font-bold text-white text-sm truncate">
                      {bike.make} {bike.model}
                    </h4>
                    <RegPlateBadge regNo={bike.regNo} size="sm" />
                  </div>
                </div>
                <span className="bg-amber-500/12 border border-amber-500/30 text-amber-400 font-bold px-2.5 py-1 rounded-full text-[9px] uppercase tracking-wider shrink-0">
                  Returned
                </span>
              </div>

              {bike.returnedDate && (
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
                  <Calendar size={12} className="text-slate-500" />
                  Returned on{" "}
                  <span className="text-slate-200 font-bold">
                    {new Date(bike.returnedDate).toLocaleDateString("en-GB")}
                  </span>
                </div>
              )}

              {bike.returnReason && (
                <div className="p-3 bg-orange-500/[0.08] rounded-xl border border-orange-500/20">
                  <p className="font-bold text-orange-400 uppercase tracking-[0.18em] text-[9px] mb-1">
                    Return Reason
                  </p>
                  <p className="text-xs text-orange-100/90 font-medium leading-relaxed">
                    {bike.returnReason}
                  </p>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
