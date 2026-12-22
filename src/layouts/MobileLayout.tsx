// src/layouts/MobileLayout.tsx
import { useState, useEffect } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import {
  Menu,
  Bell,
  X,
  LogOut,
  LayoutDashboard,
  Bike,
  Plus,
  Undo2,
  CheckCircle,
  BarChart3,
  Receipt,
  ChevronRight,
} from "lucide-react";
import { cn } from "../lib/utils";
import { useAuthStore } from "../stores/useAuthStore";
import { useNotificationStore } from "../stores/useNotificationStore";
import ConfirmAlert from "../components/ConfirmAlert";
import { onMessage } from "firebase/messaging";
import { messaging } from "../firebase/config";
import { collection, query, orderBy, onSnapshot } from "firebase/firestore";
import { db } from "../firebase/config";

const NAV_ITEMS = [
  { label: "Dashboard", path: "/", icon: LayoutDashboard, accent: "text-orange-400", activeBg: "bg-orange-500/15 border-orange-500/30 text-white" },
  { label: "Inventory", path: "/inventory", icon: Bike, accent: "text-sky-400", activeBg: "bg-sky-500/15 border-sky-500/30 text-white" },
  { label: "Sold Bikes", path: "/sold-bikes", icon: CheckCircle, accent: "text-emerald-400", activeBg: "bg-emerald-500/15 border-emerald-500/30 text-white" },
  { label: "Returned Bikes", path: "/returned-bikes", icon: Undo2, accent: "text-amber-400", activeBg: "bg-amber-500/15 border-amber-500/30 text-white" },
  { label: "Total Gross", path: "/total-gross", icon: BarChart3, accent: "text-violet-400", activeBg: "bg-violet-500/15 border-violet-500/30 text-white" },
  { label: "Shop Maintenance", path: "/maintenance", icon: Receipt, accent: "text-rose-400", activeBg: "bg-rose-500/15 border-rose-500/30 text-white" },
];

export default function MobileLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuthStore();

  // Zustand Store variables
  const { notifications, setNotifications, markAsRead } = useNotificationStore();
  const unreadCount = notifications.filter((n) => !n.read).length;

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [showLogoutAlert, setShowLogoutAlert] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Show floating bottom dock on main hub screens (hide on focused detail/form screens)
  const showBottomDock = [
    "/",
    "/inventory",
    "/sold-bikes",
    "/maintenance",
    "/total-gross",
    "/returned-bikes",
    "/capital",
    "/net-profit",
    "/stock-details",
    "/notifications",
  ].includes(location.pathname);

  // Hide global header on BikeDetails (it has its own immersive hero photo header)
  const isImmersiveRoute = location.pathname.startsWith("/bike/");

  useEffect(() => {
    // 1. LIVE DB LISTENER
    const q = query(collection(db, "notifications"), orderBy("timestamp", "desc"));
    const unsubDB = onSnapshot(
      q,
      (snapshot) => {
        const notifs = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as any;
        setNotifications(notifs);
      },
      (error) => {
        console.error("FIRESTORE RULES ERROR:", error);
      }
    );

    // 2. SYSTEM POPUP GENERATOR
    if (!messaging) return;
    const unsubFCM = onMessage(messaging, (payload) => {
      if (Notification.permission === "granted") {
        navigator.serviceWorker.ready.then((registration) => {
          registration.showNotification(payload.notification?.title || "MotoTrack Alert", {
            body: payload.notification?.body || "",
            icon: "https://cdn-icons-png.flaticon.com/512/2950/2950664.png",
            data: { bikeId: payload.data?.bikeId },
          });
        });
      }
    });

    return () => {
      unsubDB();
      unsubFCM();
    };
  }, [setNotifications]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      navigate("/login");
    } catch (error) {
      console.error("Logout failed", error);
    } finally {
      setIsLoggingOut(false);
      setShowLogoutAlert(false);
    }
  };

  return (
    <div className="fixed inset-0 w-full h-[100dvh] flex items-center justify-center overflow-hidden bg-[#050608]">
      {/* Subtle Desktop Ambient Glow Behind Phone Frame */}
      <div className="hidden sm:block absolute w-[520px] h-[520px] rounded-full bg-orange-600/12 blur-[140px] -top-24 left-1/2 -translate-x-1/2 pointer-events-none" />
      <div className="hidden sm:block absolute w-[380px] h-[380px] rounded-full bg-sky-500/6 blur-[120px] bottom-0 right-1/4 pointer-events-none" />

      <div
        className={cn(
          "relative z-10 w-full h-full flex overflow-hidden bg-showroom sm:max-w-[430px] sm:h-[92vh] sm:rounded-[2.75rem] sm:shadow-[0_32px_90px_-15px_rgba(0,0,0,0.95)] sm:border sm:border-white/12 sm:ring-[6px] sm:ring-[#12141c]"
        )}
      >
        {/* 1. Left Sidebar Drawer */}
        <aside
          className={cn(
            "absolute inset-y-0 left-0 w-[82%] bg-[#0e1017]/98 backdrop-blur-2xl flex flex-col z-[60] border-r border-white/10 shadow-[20px_0_60px_rgba(0,0,0,0.85)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
            isDrawerOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          {/* Drawer Brand Header */}
          <div className="relative p-5 border-b border-white/8 shrink-0 overflow-hidden">
            <div className="absolute -top-10 -right-10 w-36 h-36 rounded-full bg-orange-500/20 blur-[45px] pointer-events-none" />
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#161923] border border-white/10 p-1.5 flex items-center justify-center shadow-lg shrink-0">
                  <img
                    src="/logo.png"
                    alt="JP Bikes"
                    className="w-full h-full object-contain logo-chrome"
                  />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-white tracking-tight leading-none">
                    JP <span className="text-orange-500">BIKES</span>
                  </h2>
                  <p className="text-[10px] text-slate-400 uppercase tracking-[0.2em] font-semibold mt-1.5">
                    Showroom Portal
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsDrawerOpen(false)}
                className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center border border-white/8 cursor-pointer transition-colors"
                aria-label="Close menu"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Drawer Primary Add Action */}
          <div className="px-4 pt-4 pb-2 shrink-0">
            <button
              onClick={() => {
                navigate("/add-bike");
                setIsDrawerOpen(false);
              }}
              className="w-full py-3 px-4 rounded-2xl btn-copper font-display font-bold text-sm flex items-center justify-center gap-2 border-none cursor-pointer"
            >
              <Plus size={18} strokeWidth={2.8} />
              Add New Bike
            </button>
          </div>

          {/* Drawer Navigation */}
          <nav className="flex-1 overflow-y-auto no-scrollbar px-3 py-2 space-y-1">
            <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">
              Navigation
            </p>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <button
                  key={item.path}
                  onClick={() => {
                    navigate(item.path);
                    setIsDrawerOpen(false);
                  }}
                  className={cn(
                    "group flex items-center justify-between w-full px-3.5 py-3 rounded-2xl font-semibold text-sm cursor-pointer border transition-all duration-200 active:scale-[0.98]",
                    isActive
                      ? item.activeBg
                      : "bg-transparent border-transparent text-slate-300 hover:bg-white/[0.05] hover:text-white"
                  )}
                >
                  <span className="flex items-center gap-3.5">
                    <span
                      className={cn(
                        "w-9 h-9 rounded-xl flex items-center justify-center transition-colors",
                        isActive ? "bg-white/10" : "bg-white/[0.04] group-hover:bg-white/[0.08]"
                      )}
                    >
                      <Icon size={18} className={isActive ? item.accent : "text-slate-400 group-hover:text-slate-200"} />
                    </span>
                    {item.label}
                  </span>
                  <ChevronRight
                    size={15}
                    className={cn(
                      "transition-transform",
                      isActive ? "text-white/70 translate-x-0" : "text-slate-600 group-hover:translate-x-0.5"
                    )}
                  />
                </button>
              );
            })}
          </nav>

          {/* Drawer Footer */}
          <div className="p-4 border-t border-white/8 bg-black/25 shrink-0">
            <button
              onClick={() => {
                setIsDrawerOpen(false);
                setShowLogoutAlert(true);
              }}
              className="flex items-center justify-between w-full px-4 py-3 rounded-2xl text-rose-400 font-bold text-sm hover:bg-rose-500/10 border border-rose-500/15 cursor-pointer transition-all active:scale-[0.98]"
            >
              <span className="flex items-center gap-3">
                <LogOut size={18} /> Sign Out
              </span>
              <span className="text-[10px] font-semibold text-rose-400/70 uppercase tracking-widest">
                Admin
              </span>
            </button>
          </div>
        </aside>

        {isDrawerOpen && (
          <div
            onClick={() => setIsDrawerOpen(false)}
            className="absolute inset-0 z-50 bg-black/65 backdrop-blur-xs cursor-pointer animate-in fade-in duration-150"
          />
        )}

        {/* 2. Main Content Area */}
        <div className="relative w-full h-full flex flex-col z-10 bg-showroom">
          {!isImmersiveRoute && (
            <header className="sticky top-0 z-20 flex items-center justify-between px-4 py-3 bg-[#090a0e]/80 backdrop-blur-xl border-b border-white/[0.07] shrink-0">
              <button
                onClick={() => setIsDrawerOpen(true)}
                className="w-10 h-10 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-slate-300 hover:text-white flex items-center justify-center border border-white/[0.08] cursor-pointer transition-all active:scale-90"
                aria-label="Open menu"
              >
                <Menu size={19} />
              </button>

              <button
                onClick={() => navigate("/")}
                className="flex items-center gap-2.5 bg-transparent border-none cursor-pointer group"
              >
                <div className="w-8 h-8 rounded-lg bg-[#161923] border border-white/10 p-1 flex items-center justify-center shadow-sm">
                  <img
                    src="/logo.png"
                    alt="JP Bikes"
                    className="w-full h-full object-contain logo-chrome"
                  />
                </div>
                <div className="text-left">
                  <span className="font-display font-bold text-[15px] text-white tracking-wider leading-none block">
                    JP <span className="text-orange-500">BIKES</span>
                  </span>
                  <span className="text-[9px] font-semibold text-slate-500 uppercase tracking-[0.2em] flex items-center gap-1 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Live Admin
                  </span>
                </div>
              </button>

              <button
                onClick={() => setIsNotificationOpen(true)}
                className="relative w-10 h-10 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-slate-300 hover:text-white flex items-center justify-center border border-white/[0.08] cursor-pointer transition-all active:scale-90"
                aria-label="Notifications"
              >
                <Bell
                  size={19}
                  className={cn(unreadCount > 0 && "animate-bell-ring text-orange-400")}
                />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4.5 min-w-[18px] px-1 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-rose-500 text-[9px] font-extrabold text-white border-2 border-[#090a0e] shadow-lg shadow-orange-500/40">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>
            </header>
          )}

          {/* Scrollable Route Content with Smooth Enter Transition */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden relative z-10 no-scrollbar">
            <div key={location.pathname} className="animate-page-enter min-h-full">
              <Outlet />
            </div>
          </div>

          {/* Floating Glass Bottom Navigation Dock */}
          {showBottomDock && (
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-30 flex justify-center">
              <nav className="pointer-events-auto w-full max-w-[390px] px-2 py-1.5 rounded-[1.75rem] bg-[#12151e]/88 backdrop-blur-2xl border border-white/10 shadow-[0_16px_40px_-8px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.08)_inset] flex items-center justify-around">
                {[
                  { path: "/", label: "Home", icon: LayoutDashboard },
                  { path: "/inventory", label: "Stock", icon: Bike },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = location.pathname === tab.path;
                  return (
                    <button
                      key={tab.path}
                      onClick={() => navigate(tab.path)}
                      className={cn(
                        "relative flex flex-col items-center justify-center gap-0.5 w-16 py-1.5 rounded-2xl border-none bg-transparent cursor-pointer transition-all duration-200 active:scale-90",
                        active ? "text-orange-400" : "text-slate-500 hover:text-slate-300"
                      )}
                    >
                      <Icon size={20} strokeWidth={active ? 2.4 : 1.9} />
                      <span className="text-[9px] font-bold tracking-wide">{tab.label}</span>
                      {active && (
                        <span className="absolute -bottom-0.5 w-5 h-[3px] rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.8)]" />
                      )}
                    </button>
                  );
                })}

                {/* Center Raised Quick-Add Bike Button */}
                <button
                  onClick={() => navigate("/add-bike")}
                  className="-mt-6 w-14 h-14 rounded-2xl btn-copper flex items-center justify-center border-[3px] border-[#090a0e] cursor-pointer active:scale-90 transition-transform rotate-0 hover:rotate-90 duration-300"
                  aria-label="Add Bike"
                >
                  <Plus size={25} strokeWidth={3} className="text-[#090a0e]" />
                </button>

                {[
                  { path: "/sold-bikes", label: "Sold", icon: CheckCircle },
                  { path: "/maintenance", label: "Bills", icon: Receipt },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = location.pathname === tab.path;
                  return (
                    <button
                      key={tab.path}
                      onClick={() => navigate(tab.path)}
                      className={cn(
                        "relative flex flex-col items-center justify-center gap-0.5 w-16 py-1.5 rounded-2xl border-none bg-transparent cursor-pointer transition-all duration-200 active:scale-90",
                        active ? "text-orange-400" : "text-slate-500 hover:text-slate-300"
                      )}
                    >
                      <Icon size={20} strokeWidth={active ? 2.4 : 1.9} />
                      <span className="text-[9px] font-bold tracking-wide">{tab.label}</span>
                      {active && (
                        <span className="absolute -bottom-0.5 w-5 h-[3px] rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.8)]" />
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          )}
        </div>

        {/* 3. Right Notification Panel */}
        <aside
          className={cn(
            "absolute inset-y-0 right-0 w-[86%] bg-[#0e1017]/98 backdrop-blur-2xl z-[60] border-l border-white/10 flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] shadow-[-20px_0_60px_rgba(0,0,0,0.85)]",
            isNotificationOpen ? "translate-x-0" : "translate-x-full"
          )}
        >
          <div className="flex items-center justify-between p-5 border-b border-white/8 shrink-0">
            <div>
              <h2 className="font-display text-lg font-bold text-white leading-tight">
                Live Alerts
              </h2>
              <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
                {unreadCount > 0 ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                    <span className="text-orange-400 font-semibold">{unreadCount} unread</span>
                  </>
                ) : (
                  "All caught up"
                )}
              </p>
            </div>
            <button
              onClick={() => setIsNotificationOpen(false)}
              className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center border border-white/8 cursor-pointer transition-colors"
              aria-label="Close alerts"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-2.5">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-500 gap-2">
                <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/8 flex items-center justify-center">
                  <Bell size={24} className="text-slate-600" />
                </div>
                <p className="text-sm font-semibold">No new alerts</p>
              </div>
            ) : (
              notifications.slice(0, 10).map((notif, idx) => (
                <div
                  key={notif.id}
                  style={{ ["--i" as string]: idx }}
                  onClick={() => {
                    markAsRead(notif.id);
                    if (notif.bikeId) {
                      setIsNotificationOpen(false);
                      navigate(`/bike/${notif.bikeId}`);
                    }
                  }}
                  className={cn(
                    "p-3.5 rounded-2xl border transition-all cursor-pointer active:scale-[0.98]",
                    isNotificationOpen && "animate-stagger",
                    notif.read
                      ? "bg-white/[0.025] border-white/[0.06] opacity-70 hover:opacity-100"
                      : "bg-orange-500/[0.08] border-orange-500/25 shadow-md"
                  )}
                >
                  <div className="flex justify-between items-start gap-2 mb-1">
                    <h4
                      className={cn(
                        "text-sm font-bold leading-snug",
                        notif.read ? "text-slate-300" : "text-white"
                      )}
                    >
                      {notif.title}
                    </h4>
                    {!notif.read && (
                      <span className="w-2 h-2 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.9)] shrink-0 mt-1.5" />
                    )}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{notif.body}</p>
                </div>
              ))
            )}
          </div>

          <div className="p-4 border-t border-white/8 bg-black/25 shrink-0">
            <button
              onClick={() => {
                setIsNotificationOpen(false);
                navigate("/notifications");
              }}
              className="w-full p-3 bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-orange-400 font-bold text-sm rounded-2xl cursor-pointer transition-all active:scale-[0.98]"
            >
              View All History →
            </button>
          </div>
        </aside>

        {isNotificationOpen && (
          <div
            onClick={() => setIsNotificationOpen(false)}
            className="absolute inset-0 z-[55] bg-black/65 backdrop-blur-xs cursor-pointer animate-in fade-in duration-150"
          />
        )}

        <ConfirmAlert
          isOpen={showLogoutAlert}
          title="Sign Out"
          message="Are you sure you want to log out of your admin account?"
          confirmText="Log Out"
          isDanger={true}
          isLoading={isLoggingOut}
          icon={<LogOut size={26} />}
          onConfirm={handleLogout}
          onCancel={() => setShowLogoutAlert(false)}
        />
      </div>
    </div>
  );
}
