import { BrowserRouter, Route, Routes } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout.jsx';
import ProtectedRoute from './components/common/ProtectedRoute.jsx';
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

export default function App() {
  return (
    <BrowserRouter>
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
    </BrowserRouter>
  );
}
