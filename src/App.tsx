// src/App.tsx
import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MobileLayout from './layouts/MobileLayout';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import { useAuthStore } from './stores/useAuthStore';
import AddBike from './pages/AddBike';
import Inventory from './pages/Inventory';
import BikeDetails from './pages/BikeDetails';
import NotificationsPage from './pages/NotificationsPage';
import CapitalInvestedPage from './pages/CapitalInvestedPage';
import BikesInStockPage from './pages/BikesInStockPage';
import NetProfitPage from './pages/NetProfitPage';
import ReturnedBikesPage from './pages/ReturnedBikesPage';
import EditBikePage from './pages/EditBikePage';
import SoldBikesPage from './pages/SoldBikesPage';
import MaintenancePage from './pages/MaintenancePage';
import TotalGrossPage from './pages/TotalGrossPage';

function App() {
  const { user, isInitialized, initAuth } = useAuthStore();

  // App start aagum pothu Firebase auth check pannum
  useEffect(() => {
    initAuth();
  }, [initAuth]);

  // Firebase check panni mudikura varaikum branded showroom splash kaatum
  if (!isInitialized) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-showroom relative overflow-hidden">
        <div className="absolute w-72 h-72 rounded-full bg-orange-500/15 blur-[90px] animate-float-glow pointer-events-none" />
        <div className="relative z-10 flex flex-col items-center gap-6 animate-in zoom-in-95">
          <div className="w-24 h-24 rounded-[1.75rem] bg-[#141720] border border-white/10 shadow-2xl shadow-black/80 flex items-center justify-center p-2.5 ring-1 ring-orange-500/20">
            <img
              src="/logo.png"
              alt="JP Bikes"
              className="w-full h-full object-contain logo-chrome"
            />
          </div>
          <div className="text-center space-y-1">
            <h1 className="font-display text-xl font-bold tracking-wider text-white uppercase">
              JP <span className="text-orange-500">Bikes</span>
            </h1>
            <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-slate-500">
              Showroom Admin
            </p>
          </div>
          <div className="w-36 h-[3px] rounded-full bg-white/10 overflow-hidden relative">
            <div className="absolute inset-y-0 w-1/2 rounded-full bg-gradient-to-r from-transparent via-orange-500 to-amber-300 animate-rev-bar" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
        
        {/* Protected Routes Wrapper */}
        <Route path="/" element={user ? <MobileLayout /> : <Navigate to="/login" />}>
          <Route index element={<Dashboard />} />
          <Route path="add-bike" element={<AddBike />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="bike/:id" element={<BikeDetails />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="net-profit" element={<NetProfitPage />} />
          <Route path="capital" element={<CapitalInvestedPage />} />
          <Route path="returned-bikes" element={<ReturnedBikesPage />} />
          <Route path="edit-bike/:id" element={<EditBikePage />} />
          <Route path="stock-details" element={<BikesInStockPage />} />
          <Route path="sold-bikes" element={<SoldBikesPage />} />
          <Route path="maintenance" element={<MaintenancePage />} />
          <Route path="total-gross" element={<TotalGrossPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;