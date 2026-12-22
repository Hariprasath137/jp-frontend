// src/pages/NotificationsPage.tsx
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Trash2, Bell } from "lucide-react";
import { useNotificationStore } from "../stores/useNotificationStore";
import { cn } from "../lib/utils";

export default function NotificationsPage() {
  const navigate = useNavigate();
  const { notifications, markAsRead, clearAll } = useNotificationStore();

  const groupedNotifications = notifications.reduce((groups, notif) => {
    const date = new Date(notif.timestamp).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    if (!groups[date]) groups[date] = [];
    groups[date].push(notif);
    return groups;
  }, {} as Record<string, typeof notifications>);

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
              Alert History
            </h1>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em]">
              {notifications.length} Total Events
            </p>
          </div>
        </div>
        {notifications.length > 0 && (
          <button
            onClick={clearAll}
            className="px-3 py-1.5 rounded-xl bg-rose-500/12 border border-rose-500/25 text-rose-400 hover:bg-rose-500/20 cursor-pointer flex items-center gap-1.5 text-xs font-bold transition-all active:scale-95"
          >
            <Trash2 size={13} /> Clear
          </button>
        )}
      </header>

      <div className="p-4 flex-1">
        {Object.keys(groupedNotifications).length === 0 ? (
          <div className="moto-card rounded-3xl flex flex-col items-center justify-center py-16 text-slate-500">
            <Bell size={40} className="mb-3 text-slate-700" />
            <p className="font-display font-bold text-slate-300">No notifications yet</p>
          </div>
        ) : (
          Object.entries(groupedNotifications).map(([date, notifs]) => (
            <div key={date} className="mb-6">
              <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.22em] mb-2.5 pl-1">
                {date}
              </h3>
              <div className="space-y-2.5">
                {notifs.map((notif, idx) => (
                  <div
                    key={notif.id}
                    style={{ ["--i" as string]: Math.min(idx, 10) }}
                    onClick={() => {
                      markAsRead(notif.id);
                      if (notif.bikeId) navigate(`/bike/${notif.bikeId}`);
                    }}
                    className={cn(
                      "animate-stagger p-4 rounded-2xl border transition-all cursor-pointer active:scale-[0.98]",
                      notif.read
                        ? "moto-card opacity-75 hover:opacity-100"
                        : "bg-orange-500/[0.08] border-orange-500/30 shadow-lg"
                    )}
                  >
                    <div className="flex justify-between items-start gap-2 mb-1">
                      <h4
                        className={cn(
                          "font-display text-sm font-bold",
                          notif.read ? "text-slate-300" : "text-white"
                        )}
                      >
                        {notif.title}
                      </h4>
                      {!notif.read && (
                        <span className="w-2 h-2 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.9)] shrink-0 mt-1.5" />
                      )}
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed mb-2">
                      {notif.body}
                    </p>
                    <p className="text-[10px] text-slate-500 font-semibold font-mono">
                      {new Date(notif.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
