// src/components/RegPlateBadge.tsx
import { cn } from "../lib/utils";

interface RegPlateBadgeProps {
  regNo: string;
  size?: "sm" | "md";
  className?: string;
}

export default function RegPlateBadge({
  regNo,
  size = "sm",
  className,
}: RegPlateBadgeProps) {
  if (!regNo) return null;

  return (
    <span
      className={cn(
        "inline-flex items-center overflow-hidden rounded-[6px] border border-white/15 bg-[#0e1017] font-mono font-bold tracking-wider text-slate-200 uppercase shadow-sm shrink-0",
        size === "sm" ? "text-[10px] leading-none" : "text-[11px] leading-none",
        className
      )}
    >
      <span
        className={cn(
          "flex flex-col items-center justify-center bg-gradient-to-b from-sky-500 to-blue-700 text-white font-sans font-extrabold shrink-0",
          size === "sm" ? "px-1 py-[3px] text-[6px]" : "px-1.5 py-1 text-[7px]"
        )}
      >
        <span className="block w-1 h-1 rounded-full bg-amber-300/90 mb-[1px]" />
        IND
      </span>
      <span className={cn(size === "sm" ? "px-1.5 py-[3px]" : "px-2 py-1")}>
        {regNo}
      </span>
    </span>
  );
}
