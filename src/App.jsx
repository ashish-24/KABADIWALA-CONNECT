import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { VisionProvider } from './context/VisionContext';
import MobileBottomNav from './components/MobileBottomNav';
import SwachhAnthemPlayer from './components/SwachhAnthemPlayer';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const HowItWorksPage = lazy(() => import('./pages/HowItWorksPage'));
const MaterialsPage = lazy(() => import('./pages/MaterialsPage'));
const WasteMarketplacePage = lazy(() => import('./pages/WasteMarketplacePage'));
const EstimatorPage = lazy(() => import('./pages/EstimatorPage'));
const FindRecyclersPage = lazy(() => import('./pages/FindRecyclersPage'));
const RecyclerProfilePage = lazy(() => import('./pages/RecyclerProfilePage'));
const EcoImpactPage = lazy(() => import('./pages/EcoImpactPage'));
const SafetyPage = lazy(() => import('./pages/SafetyPage'));
const SafetyGuidePage = lazy(() => import('./pages/SafetyGuidePage'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const AuthStatesPage = lazy(() => import('./pages/AuthStatesPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const CollectorPortal = lazy(() => import('./pages/CollectorPortal'));
const RecyclerPortal = lazy(() => import('./pages/RecyclerPortal'));
const AdminPortal = lazy(() => import('./pages/AdminPortal'));

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAFAFC] text-sm font-semibold text-[#6C47FF]">
      Loading Kabadiwala Connect…
    </div>
  );
}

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
            <Suspense fallback={<PageLoader />}>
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
            </Suspense>
            <MobileBottomNav />
        <SwachhAnthemPlayer />
        </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </VisionProvider>
  );
}
