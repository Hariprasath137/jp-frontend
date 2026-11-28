// src/components/Skeletons.tsx
import { cn } from "../lib/utils";

const Bone = ({ className }: { className?: string }) => (
  <div className={cn("animate-pulse bg-slate-200/80 rounded-xl", className)} />
);

// 1. Dashboard (Net Profit + Total Gross + 2 Grid Cards + Maintenance + Recent)
export function DashboardSkeleton() {
  return (
    <div className="p-5 pb-24 bg-slate-50 min-h-full space-y-4">
      <div className="mb-6 space-y-2">
        <Bone className="h-3 w-20" />
        <Bone className="h-7 w-40" />
      </div>

      {/* Hero Net Profit Card */}
      <div className="bg-slate-900/90 p-6 rounded-[2rem] space-y-5 animate-pulse">
        <div className="flex justify-between">
          <div className="w-11 h-11 rounded-2xl bg-white/10" />
          <div className="w-10 h-10 rounded-xl bg-white/10" />
        </div>
        <div className="space-y-2.5">
          <div className="h-3.5 w-36 bg-white/10 rounded-lg" />
          <div className="h-10 w-48 bg-white/15 rounded-xl" />
        </div>
        <div className="h-10 w-full bg-white/10 rounded-xl" />
      </div>

      {/* Total Gross Card */}
      <Bone className="h-36 w-full rounded-[2rem] bg-indigo-200/60" />

      {/* Invested & In Stock Grid */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-[2rem] border border-slate-100 space-y-3">
          <Bone className="w-10 h-10 rounded-2xl" />
          <Bone className="h-3 w-16" />
          <Bone className="h-6 w-24" />
        </div>
        <div className="bg-white p-5 rounded-[2rem] border border-slate-100 space-y-3">
          <Bone className="w-10 h-10 rounded-2xl" />
          <Bone className="h-3 w-16" />
          <Bone className="h-6 w-20" />
        </div>
      </div>

      {/* Maintenance Bar */}
      <Bone className="h-16 w-full rounded-2xl" />

      {/* Recent Additions */}
      <div className="pt-4 space-y-3">
        <Bone className="h-5 w-36" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-white p-3.5 rounded-2xl border border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <Bone className="w-14 h-14 rounded-xl shrink-0" />
              <div className="space-y-2">
                <Bone className="h-4 w-28" />
                <Bone className="h-3 w-20" />
              </div>
            </div>
            <div className="space-y-2 flex flex-col items-end">
              <Bone className="h-4 w-14" />
              <Bone className="h-3.5 w-16" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// 2. Stats + List Pages (NetProfit, Capital, BikesInStock, TotalGross, Maintenance)
export function StatsPageSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="p-4 space-y-4">
      <Bone className="h-40 w-full rounded-[2rem]" />
      <Bone className="h-3.5 w-32 mt-2" />
      <div className="space-y-3">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="bg-white p-4 rounded-2xl border border-slate-100 space-y-3">
            <div className="flex justify-between">
              <Bone className="h-4 w-32" />
              <Bone className="h-5 w-16 rounded-lg" />
            </div>
            <Bone className="h-3 w-full" />
            <Bone className="h-3 w-2/3" />
          </div>
        ))}
      </div>
    </div>
  );
}

// 3. Bike Card Lists (Inventory, SoldBikes, ReturnedBikes)
export function BikeListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-white p-3.5 rounded-2xl border border-slate-100 flex gap-4">
          <Bone className="w-24 h-24 rounded-xl shrink-0" />
          <div className="flex-1 py-1 flex flex-col justify-between">
            <div className="space-y-2">
              <Bone className="h-4 w-3/4" />
              <Bone className="h-3 w-1/2" />
            </div>
            <div className="flex justify-between items-center">
              <Bone className="h-3 w-16" />
              <Bone className="h-5 w-20" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// 4. Bike Details Page
export function BikeDetailsSkeleton() {
  return (
    <div className="w-full h-full bg-slate-50 overflow-hidden">
      <Bone className="w-full h-[35vh] min-h-62.5 rounded-none" />
      <div className="px-4 -mt-4 relative z-10">
        <div className="bg-white rounded-4xl p-6 space-y-5 shadow-xl border border-slate-100">
          <div className="space-y-2">
            <Bone className="h-7 w-48" />
            <Bone className="h-3.5 w-32" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Bone className="h-20 rounded-2xl" />
            <Bone className="h-20 rounded-2xl" />
          </div>
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <Bone className="h-4 w-36" />
            <Bone className="h-3.5 w-full" />
            <Bone className="h-3.5 w-full" />
            <Bone className="h-3.5 w-4/5" />
          </div>
        </div>
      </div>
    </div>
  );
}