import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { VisionProvider } from './context/VisionContext';
import MobileBottomNav from './components/MobileBottomNav';
import SwachhAnthemPlayer from './components/SwachhAnthemPlayer';
import LandingPage from './pages/LandingPage';
import HowItWorksPage from './pages/HowItWorksPage';
import MaterialsPage from './pages/MaterialsPage';
import WasteMarketplacePage from './pages/WasteMarketplacePage';
import EstimatorPage from './pages/EstimatorPage';
import FindRecyclersPage from './pages/FindRecyclersPage';
import RecyclerProfilePage from './pages/RecyclerProfilePage';
import EcoImpactPage from './pages/EcoImpactPage';
import SafetyPage from './pages/SafetyPage';
import SafetyGuidePage from './pages/SafetyGuidePage';
import AuthPage from './pages/AuthPage';
import AuthStatesPage from './pages/AuthStatesPage';
import ProfilePage from './pages/ProfilePage';
import CollectorPortal from './pages/CollectorPortal';
import RecyclerPortal from './pages/RecyclerPortal';
import AdminPortal from './pages/AdminPortal';

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFC] text-sm font-semibold text-[#6C47FF]">
        Loading Kabadiwala Connect…
      </div>
    );
  }
  if (!user) return <Navigate to="/auth?mode=login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default function App() {
  return (
    <VisionProvider>
      <LanguageProvider>
        <AuthProvider>
          <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/materials" element={<MaterialsPage />} />
          <Route path="/marketplace" element={<WasteMarketplacePage />} />
          <Route path="/estimator" element={<EstimatorPage />} />
          <Route path="/find-recyclers" element={<FindRecyclersPage />} />
          <Route path="/find-recyclers/:id" element={<RecyclerProfilePage />} />
          <Route path="/eco-impact" element={<EcoImpactPage />} />
          <Route path="/safety" element={<SafetyPage />} />
          <Route path="/safety/guide" element={<SafetyGuidePage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/auth/states" element={<AuthStatesPage />} />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/portal"
            element={
              <ProtectedRoute allowedRoles={['collector', 'household', 'admin']}>
                <CollectorPortal />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recycler"
            element={
              <ProtectedRoute allowedRoles={['recycler', 'admin']}>
                <RecyclerPortal />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminPortal />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <MobileBottomNav />
        <SwachhAnthemPlayer />
        </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </VisionProvider>
  );
}
