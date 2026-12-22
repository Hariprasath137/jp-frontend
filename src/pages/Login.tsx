// src/pages/Login.tsx
import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebase/config";
import { useNavigate } from "react-router-dom";
import { Loader2, Eye, EyeOff, ArrowRight, ShieldCheck, Mail, Lock } from "lucide-react";
import { cn } from "../lib/utils";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      await signInWithEmailAndPassword(auth, email, password);
      navigate("/");
    } catch (err: any) {
      setError("Invalid email or password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-showroom p-5 relative overflow-hidden">
      {/* Ambient Motorsport Copper & Steel Glows */}
      <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-orange-500/20 blur-[110px] animate-float-glow pointer-events-none" />
      <div className="absolute -bottom-28 -left-24 w-80 h-80 rounded-full bg-sky-500/12 blur-[110px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-[400px] animate-in zoom-in-95 duration-200">
        {/* Top Brand Emblem */}
        <div className="flex flex-col items-center mb-7 text-center">
          <div className="w-24 h-24 rounded-[1.85rem] bg-[#141720] border border-white/12 p-2.5 flex items-center justify-center shadow-[0_24px_60px_-12px_rgba(0,0,0,0.9)] ring-1 ring-orange-500/25 mb-5">
            <img
              src="/logo.png"
              alt="JP Bikes Logo"
              className="w-full h-full object-contain logo-chrome"
            />
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/25 text-orange-400 text-[10px] font-bold uppercase tracking-[0.22em] mb-3">
            <ShieldCheck size={12} /> Admin Command Center
          </span>
          <h1 className="font-display text-3xl font-bold text-white tracking-tight">
            JP <span className="text-orange-500">BIKES</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1.5">
            Buy • Sell • Exchange — Inventory & Profit Portal
          </p>
        </div>

        {/* Auth Card */}
        <div className="moto-card rounded-[2rem] p-6 sm:p-7">
          {error && (
            <div className="mb-5 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs font-semibold text-center animate-in fade-in">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3.5 rounded-2xl moto-input text-sm font-medium"
                  placeholder="admin@jpbikes.in"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-2">
                Password
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-12 py-3.5 rounded-2xl moto-input text-sm font-medium"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-orange-400 transition-colors border-none bg-transparent cursor-pointer p-1"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={cn(
                "w-full py-3.5 rounded-2xl btn-copper font-display font-bold text-sm flex justify-center items-center gap-2 mt-3 border-none cursor-pointer",
                loading && "opacity-75 cursor-not-allowed"
              )}
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" /> Authenticating...
                </>
              ) : (
                <>
                  Enter Showroom <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-600 mt-6">
          Est. 2024 • Quality Pre-Owned Motorcycles
        </p>
      </div>
    </div>
  );
}
