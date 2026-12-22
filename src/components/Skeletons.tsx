// src/components/Skeletons.tsx
import { cn } from "../lib/utils";

const Bone = ({ className }: { className?: string }) => (
  <div className={cn("skeleton-shimmer rounded-xl", className)} />
);

// 1. Dashboard Skeleton (Hero Net Profit + Gross + 2 Grid + Maintenance + Recent)
export function DashboardSkeleton() {
  return (
    <div className="p-4 pb-28 min-h-full space-y-4">
      <div className="pt-1 pb-1 flex justify-between items-end">
        <div className="space-y-2">
          <Bone className="h-3 w-20" />
          <Bone className="h-7 w-44" />
        </div>
        <Bone className="h-8 w-20 rounded-full" />
      </div>

      {/* Hero Net Profit Shimmer Card */}
      <div className="moto-card p-6 rounded-[2rem] space-y-5 relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-36 h-36 rounded-full bg-orange-500/10 blur-[40px]" />
        <div className="flex justify-between">
          <Bone className="w-11 h-11 rounded-2xl" />
          <div className="flex gap-2">
            <Bone className="w-10 h-10 rounded-xl" />
            <Bone className="w-8 h-10 rounded-xl" />
          </div>
        </div>
        <div className="space-y-2.5">
          <Bone className="h-3.5 w-36" />
          <div className="h-10 w-52 skeleton-shimmer-copper rounded-xl" />
        </div>
        <div className="flex items-end gap-2 h-10">
          {[35, 55, 42, 74, 58, 86, 100].map((h, idx) => (
            <div
              key={idx}
              className="flex-1 skeleton-shimmer rounded-t-md"
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      </div>

      {/* Total Gross Card */}
      <div className="moto-card p-5 rounded-[2rem] space-y-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Bone className="w-11 h-11 rounded-2xl" />
            <div className="space-y-2">
              <Bone className="h-3 w-28" />
              <Bone className="h-2.5 w-36" />
            </div>
          </div>
          <Bone className="w-9 h-9 rounded-xl" />
        </div>
        <div className="flex justify-between items-end">
          <Bone className="h-8 w-36" />
          <Bone className="h-6 w-24 rounded-full" />
        </div>
      </div>

      {/* Invested & In Stock Grid */}
      <div className="grid grid-cols-2 gap-3.5">
        {[1, 2].map((i) => (
          <div key={i} className="moto-card p-4.5 rounded-[1.75rem] space-y-3">
            <Bone className="w-10 h-10 rounded-2xl" />
            <Bone className="h-2.5 w-16" />
            <Bone className="h-6 w-24" />
          </div>
        ))}
      </div>

      {/* Maintenance Bar */}
      <div className="moto-card p-4 rounded-2xl flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Bone className="w-10 h-10 rounded-xl" />
          <div className="space-y-1.5">
            <Bone className="h-3.5 w-28" />
            <Bone className="h-2.5 w-24" />
          </div>
        </div>
        <Bone className="h-6 w-20 rounded-lg" />
      </div>

      {/* Recent Additions */}
      <div className="pt-3 space-y-3">
        <div className="flex justify-between items-center">
          <Bone className="h-5 w-36" />
          <Bone className="h-4 w-14" />
        </div>
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="moto-card p-3 rounded-2xl flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <Bone className="w-14 h-14 rounded-xl shrink-0" />
              <div className="space-y-2">
                <Bone className="h-4 w-32" />
                <Bone className="h-3.5 w-24 rounded-md" />
              </div>
            </div>
            <div className="space-y-2 flex flex-col items-end">
              <Bone className="h-4 w-14 rounded-md" />
              <Bone className="h-4 w-16" />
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
      <div className="moto-card p-6 rounded-[2rem] space-y-4">
        <Bone className="h-3 w-32" />
        <div className="h-9 w-48 skeleton-shimmer-copper rounded-xl" />
        <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-white/8">
          <Bone className="h-14 rounded-2xl" />
          <Bone className="h-14 rounded-2xl" />
        </div>
      </div>
      <Bone className="h-3.5 w-32 mt-2" />
      <div className="space-y-3">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="moto-card p-4 rounded-2xl space-y-3">
            <div className="flex justify-between items-start">
              <div className="space-y-2">
                <Bone className="h-4 w-36" />
                <Bone className="h-3 w-24 rounded-md" />
              </div>
              <Bone className="h-6 w-20 rounded-lg" />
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
    <div className="space-y-3.5">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="moto-card p-3 rounded-2xl flex gap-3.5">
          <Bone className="w-24 h-24 rounded-xl shrink-0" />
          <div className="flex-1 py-0.5 flex flex-col justify-between">
            <div className="space-y-2">
              <Bone className="h-4 w-3/4" />
              <Bone className="h-4 w-28 rounded-md" />
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-white/5">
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
    <div className="w-full h-full bg-showroom overflow-hidden">
      <Bone className="w-full h-[36vh] min-h-[260px] rounded-none" />
      <div className="px-3.5 -mt-6 relative z-10">
        <div className="moto-card rounded-[2rem] p-5 space-y-5">
          <div className="space-y-2.5">
            <Bone className="h-7 w-52" />
            <Bone className="h-5 w-36 rounded-md" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Bone className="h-20 rounded-2xl" />
            <Bone className="h-20 rounded-2xl" />
          </div>
          <div className="space-y-3 pt-4 border-t border-white/8">
            <Bone className="h-4 w-36" />
            <Bone className="h-3.5 w-full" />
            <Bone className="h-3.5 w-full" />
            <Bone className="h-3.5 w-3/4" />
          </div>
        </div>
      </div>
    </div>
  );
}
