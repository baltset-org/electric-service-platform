
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { CartProvider } from "./contexts/CartContext";
import { NotificationProvider } from "./contexts/NotificationContext";
import { ReviewProvider } from "./contexts/ReviewContext";
import { PromoCodeProvider } from "./contexts/PromoCodeContext";
import { useScrollToTop } from "./hooks/useScrollToTop";
import { useTelegramAuth } from "./hooks/useTelegramAuth";
import { useWebSocket } from "./hooks/useWebSocket";
import { useEffect } from "react";
import { initPromoPushNotifications } from "./lib/promoPushNotifications";
import ErrorBoundary from "./components/ErrorBoundary";
import Home from "./pages/Home";
import Tasks from "./pages/Tasks";
import Schedule from "./pages/Schedule";
import Confirmation from "./pages/Confirmation";
import OrderHistory from "./pages/OrderHistory";
import ExecutorProfile from "./pages/ExecutorProfile";
import ExecutorPublicProfile from "./pages/ExecutorPublicProfile";
import Login from "./pages/Login";
import RoleSelection from "./pages/RoleSelection";
import FeatureDev from "./pages/FeatureDev";
import ExecutorDashboard from "./pages/ExecutorDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import AdminProducts from "./pages/AdminProducts";
import AdminUsers from "./pages/AdminUsers";
import Admin from "./pages/Admin";
import NotFound from "./pages/NotFound";
import ElectricalHome from "./pages/ElectricalHome";
import Calculator from "./pages/Calculator";
import Products from "./pages/Products";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import CheckoutPage from "./pages/CheckoutPage";
import Orders from "./pages/Orders";
import AllOrders from "./pages/AllOrders";
import Portfolio from "./pages/Portfolio";
import Profile from "./pages/Profile";
import Services from "./pages/Services";
import Contact from "./pages/Contact";
import GoogleCallback from "./pages/GoogleCallback";
import Notifications from "./pages/Notifications";
import ExecutorProfileSettings from "./pages/ExecutorProfileSettings";
import AdminExecutors from "./pages/AdminExecutors";
import SEOBuilder from "./pages/SEOBuilder";
import SeoPageView from "./pages/SeoPageView";
import Profi from "./pages/Profi";
import DynamicPage from "./pages/DynamicPage";
import TelegramAuth from "./pages/TelegramAuth";
import About from "./pages/About";

const queryClient = new QueryClient();

const ProtectedRoute = ({ children, allowedRoles }: { children: React.ReactNode, allowedRoles: string[] }) => {
  const { user } = useAuth();
  
  if (!user) return <Navigate to="/login" />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/" />;
  
  return <>{children}</>;
};

const AppRoutes = () => {
  const { user, loginWithTelegram } = useAuth();
  const navigate = useNavigate();
  useScrollToTop();

  // Автоматическая аутентификация через Telegram
  useTelegramAuth();

  // WebSocket для мастеров
  useWebSocket();

  // Обработка Telegram авторизации из URL параметров
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tgAuth = params.get('tg_auth');
    const tgId = params.get('tg_id');
    const tgUsername = params.get('tg_username');
    const tgFirstName = params.get('tg_first_name');
    const tgLastName = params.get('tg_last_name');

    if (tgAuth && tgId) {
      // Автоматически логиним/регистрируем пользователя
      const telegramUser = {
        uid: `tg_${tgId}`,
        name: `${tgFirstName} ${tgLastName || ''}`.trim(),
        phone: '', // Можно запросить позже
        role: 'client'
      };
      
      loginWithTelegram(telegramUser);
      
      // Очищаем URL
      window.history.replaceState({}, document.title, window.location.pathname);
      
      // Перенаправляем на главную
      navigate('/home');
    }
  }, [loginWithTelegram, navigate]);

  // Обработка сообщений от Service Worker для навигации при клике на уведомление
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data && event.data.type === 'NAVIGATE_TO') {
          navigate(event.data.url);
        }
      });
    }
  }, [navigate]);

  // Инициализация push-уведомлений для промокодов
  useEffect(() => {
    const cleanup = initPromoPushNotifications();
    return cleanup;
  }, []);

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
      <Route path="/role-select" element={user ? <Navigate to="/" /> : <RoleSelection />} />
      <Route path="/feature-dev" element={<FeatureDev />} />
      <Route path="/auth" element={<TelegramAuth />} />
      {/* Catch-all redirect for direct access to protected routes */}
      <Route path="/" element={<Navigate to="/electrical" replace />} />
      <Route path="/home" element={<Services />} />
      <Route path="/about" element={<About />} />
      <Route path="/calculator" element={<Calculator />} />
      <Route path="/electrical" element={<ElectricalHome />} />
      <Route path="/products" element={<Products />} />
      <Route path="/cart" element={<Cart />} />
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/portfolio" element={<Portfolio />} />
      <Route path="/profile" element={
        <ProtectedRoute allowedRoles={['admin', 'electrician']}>
          <Profile />
        </ProtectedRoute>
      } />
      <Route path="/contact" element={<Contact />} />
      <Route path="/thank-you" element={<Confirmation />} />
      <Route path="/profi" element={<Profi />} />
      <Route path="/electrician-registration" element={<Profi />} />
      <Route path="/orders" element={<Orders />} />
      <Route path="/all-orders" element={<AllOrders />} />
      <Route path="/notifications" element={<Notifications />} />
      <Route path="/google-callback" element={<GoogleCallback />} />
      <Route path="/old-home" element={<Home />} />
      <Route path="/tasks" element={<Tasks />} />
      <Route path="/schedule" element={<Schedule />} />
      <Route path="/confirmation" element={<Confirmation />} />
      <Route path="/order-history" element={<OrderHistory />} />
      <Route path="/executor-profile" element={<ExecutorProfile />} />
      <Route path="/executor-profile-settings" element={<ExecutorProfileSettings />} />
      <Route path="/executor-public-profile" element={<ExecutorPublicProfile />} />
      <Route 
        path="/executor" 
        element={
          <ProtectedRoute allowedRoles={['executor']}>
            <ExecutorDashboard />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/admin-panel" 
        element={
          <ProtectedRoute allowedRoles={['admin', 'owner']}>
            <AdminDashboard />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/admin-products" 
        element={
          <ProtectedRoute allowedRoles={['admin', 'owner']}>
            <AdminProducts />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/admin-users" 
        element={
          <ProtectedRoute allowedRoles={['admin', 'owner']}>
            <AdminUsers />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/admin-executors" 
        element={
          <ProtectedRoute allowedRoles={['admin', 'owner']}>
            <AdminExecutors />
          </ProtectedRoute>
        } 
      />
      <Route path="/seo-builder" 
        element={
          <ProtectedRoute allowedRoles={['admin', 'owner']}>
            <SEOBuilder />
          </ProtectedRoute>
        } 
      />
      {/* SEO pages with category structure: /:category/:postname/ */}
      <Route path="/:category/:slug" element={<SeoPageView />} />
      {/* Fallback for pages without category */}
      <Route path="/:slug" element={<DynamicPage />} />
      <Route 
        path="/dashboard-admin" 
        element={
          <ProtectedRoute allowedRoles={['admin', 'owner']}>
            <AdminDashboard />
          </ProtectedRoute>
        } 
      />
      <Route path="/admin" element={<Admin />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <NotificationProvider>
          <ReviewProvider>
            <PromoCodeProvider>
              <CartProvider>
                <TooltipProvider>
                  <Toaster />
                  <Sonner />
                  <BrowserRouter>
                    <AppRoutes />
                  </BrowserRouter>
                </TooltipProvider>
              </CartProvider>
            </PromoCodeProvider>
          </ReviewProvider>
        </NotificationProvider>
      </AuthProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;