import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ConsentBanner } from './components/ConsentBanner';
import { GraminAiChatbot } from './components/GraminAiChatbot';
import { Navbar } from './components/Navbar';
import { RouteSeo } from './components/RouteSeo';
import { SiteFooter } from './components/SiteFooter';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';

const IntroPage = lazy(() => import('./pages/IntroPage').then((m) => ({ default: m.IntroPage })));
const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const YojanasPage = lazy(() =>
  import('./pages/YojanasPage').then((m) => ({ default: m.YojanasPage }))
);
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const AdvisorPage = lazy(() =>
  import('./pages/AdvisorPage').then((m) => ({ default: m.AdvisorPage }))
);
const ReportPage = lazy(() => import('./pages/ReportPage').then((m) => ({ default: m.ReportPage })));
const HistoryPage = lazy(() =>
  import('./pages/HistoryPage').then((m) => ({ default: m.HistoryPage }))
);
const VerifyPage = lazy(() => import('./pages/VerifyPage').then((m) => ({ default: m.VerifyPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const PrivacyPage = lazy(() =>
  import('./pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage }))
);
const TermsPage = lazy(() => import('./pages/TermsPage').then((m) => ({ default: m.TermsPage })));
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);

const RouteLoadingFallback: React.FC = () => (
  <div className="flex min-h-[60vh] items-center justify-center bg-[#fdfdfd] text-sm font-medium text-slate-500">
    Loading GraminArtha AI...
  </div>
);

const RequireAuth: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const location = useLocation();
  const { isAuthenticated, isAuthLoading } = useAuth();

  if (isAuthLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#fdfdfd] text-sm font-medium text-slate-600">
        Verifying session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname, authRequired: true }}
      />
    );
  }
  return children;
};

function AppLayout() {
  const location = useLocation();
  const hideNavbar =
    location.pathname === '/' ||
    location.pathname === '/intro' ||
    location.pathname === '/overview';

  const hideSiteFooter =
    location.pathname === '/' ||
    location.pathname === '/intro' ||
    location.pathname === '/overview';

  return (
    <div className="flex min-h-screen flex-col bg-[#fdfdfd] text-[#141414]">
      <RouteSeo />
      {!hideNavbar && <Navbar />}
      <div className="flex-1">
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route path="/" element={<IntroPage />} />
            <Route path="/intro" element={<IntroPage />} />
            <Route path="/overview" element={<LandingPage />} />
            <Route path="/yojanas" element={<YojanasPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/advisor"
              element={
                <RequireAuth>
                  <AdvisorPage />
                </RequireAuth>
              }
            />
            <Route
              path="/report/:id"
              element={
                <RequireAuth>
                  <ReportPage />
                </RequireAuth>
              }
            />
            <Route
              path="/history"
              element={
                <RequireAuth>
                  <HistoryPage />
                </RequireAuth>
              }
            />
            <Route path="/verify" element={<VerifyPage />} />
            <Route path="/verify/:auditId" element={<VerifyPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </div>
      {!hideSiteFooter && <SiteFooter />}
      <GraminAiChatbot />
      <ConsentBanner />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppLayout />
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  );
}
