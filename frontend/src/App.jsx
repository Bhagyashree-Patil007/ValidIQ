import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout.jsx';
import ConnectedNetworkBackground from './components/common/ConnectedNetworkBackground.jsx';
import ProtectedRoute from './components/common/ProtectedRoute.jsx';
import Loader from './components/common/Loader.jsx';
import LandingPage from './pages/public/LandingPage.jsx';
import HowItWorksPage from './pages/public/HowItWorksPage.jsx';
import LoginPage from './pages/public/LoginPage.jsx';
import RegisterPage from './pages/public/RegisterPage.jsx';
import NotFoundPage from './pages/public/NotFoundPage.jsx';
import FounderDashboard from './pages/founder/FounderDashboard.jsx';
import ProductFormPage from './pages/founder/ProductFormPage.jsx';
import FounderProductValidationPage from './pages/founder/FounderProductValidationPage.jsx';
import ConsumerDashboard from './pages/consumer/ConsumerDashboard.jsx';
import ConsumerProductDetailsPage from './pages/consumer/ConsumerProductDetailsPage.jsx';
import { USER_ROLES } from './utils/constants.js';

const FounderAnalyticsPage = lazy(
  () => import('./pages/founder/FounderAnalyticsPage.jsx')
);

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <ConnectedNetworkBackground />
        <div className="app-content">
          <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/how-it-works" element={<HowItWorksPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route
                path="/founder/dashboard"
                element={
                  <ProtectedRoute allowedRoles={[USER_ROLES.FOUNDER]}>
                    <FounderDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/founder/products/new"
                element={
                  <ProtectedRoute allowedRoles={[USER_ROLES.FOUNDER]}>
                    <ProductFormPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/founder/products/:id/edit"
                element={
                  <ProtectedRoute allowedRoles={[USER_ROLES.FOUNDER]}>
                    <ProductFormPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/founder/products/:id/validation"
                element={
                  <ProtectedRoute allowedRoles={[USER_ROLES.FOUNDER]}>
                    <FounderProductValidationPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/founder/analytics"
                element={
                  <ProtectedRoute allowedRoles={[USER_ROLES.FOUNDER]}>
                    <Suspense
                      fallback={<Loader fullScreen label="Loading analytics dashboard..." />}
                    >
                      <FounderAnalyticsPage />
                    </Suspense>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/consumer/dashboard"
                element={
                  <ProtectedRoute allowedRoles={[USER_ROLES.CONSUMER]}>
                    <ConsumerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/consumer/products/:id"
                element={
                  <ProtectedRoute allowedRoles={[USER_ROLES.CONSUMER]}>
                    <ConsumerProductDetailsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
}
