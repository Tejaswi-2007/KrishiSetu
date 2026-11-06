import React from 'react';
import { BrowserRouter, Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './stores/auth';
import Layout from './components/Layout';

// Public & shared pages
import { HomePage }       from './pages/public/HomePage';
import { MarketplacePage } from './pages/marketplace/MarketplacePage';
import { LoginPage }       from './pages/auth/LoginPage';
import { RegisterPage }    from './pages/auth/RegisterPage';
import MarketPricesPage   from './pages/market-prices/MarketPricesPage';
import AuctionsPage       from './pages/auctions/AuctionsPage';
import BuyerRequestsPage  from './pages/buyer-requests/BuyerRequestsPage';
import CommunityPage      from './pages/farmer-community/CommunityPage';
import SchemesPage        from './pages/schemes/SchemesPage';
import NewsPage           from './pages/news/NewsPage';
import ProfilePage        from './pages/profile/ProfilePage';

// Farmer portal
import FarmerDashboard    from './pages/farmer/FarmerDashboard';
import MyListings         from './pages/farmer/MyListings';
import OffersInbox        from './pages/farmer/OffersInbox';
import FarmerAuctions     from './pages/farmer/FarmerAuctions';
import FarmerNotifications from './pages/farmer/FarmerNotifications';
import FpoMembership from './pages/farmer/FpoMembership';

// Trader & FPO placeholders (to be expanded later)
import TraderDashboard    from './pages/trader/TraderDashboard';
import FpoAdminDashboard  from './pages/fpo-admin/FpoAdminDashboard';

// ─── Protected Route ────────────────────────────────────────────────────────
function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles: string[];
  children: React.ReactElement;
}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return null;

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Normalise to lowercase for comparison — backend returns lowercase roles
  const role = user.role.toLowerCase();
  if (role === 'admin' || allowedRoles.map(r => r.toLowerCase()).includes(role)) {
    return children;
  }

  // Redirect to own portal (lowercase role values from backend)
  const portal: Record<string, string> = {
    farmer: '/farmer', trader: '/trader', buyer: '/trader', fpo_admin: '/fpo-admin',
  };
  return <Navigate to={portal[user.role.toLowerCase()] ?? '/'} replace />;
}

// ─── App ────────────────────────────────────────────────────────────────────
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            {/* Public */}
            <Route path="/"                 element={<HomePage />} />
            <Route path="/marketplace"      element={<MarketplacePage />} />
            <Route path="/market-prices"    element={<MarketPricesPage />} />
            <Route path="/auctions"         element={<AuctionsPage />} />
            <Route path="/buyer-requests"   element={<BuyerRequestsPage />} />
            <Route path="/farmer-community" element={<CommunityPage />} />
            <Route path="/schemes"          element={<SchemesPage />} />
            <Route path="/news"             element={<NewsPage />} />
            <Route path="/profile"          element={<ProfilePage />} />
            <Route path="/login"            element={<LoginPage />} />
            <Route path="/register"         element={<RegisterPage />} />

            {/* Farmer portal */}
            <Route path="/farmer" element={
              <ProtectedRoute allowedRoles={['FARMER']}><FarmerDashboard /></ProtectedRoute>
            } />
            <Route path="/farmer/listings" element={
              <ProtectedRoute allowedRoles={['FARMER']}><MyListings /></ProtectedRoute>
            } />
            <Route path="/farmer/offers" element={
              <ProtectedRoute allowedRoles={['FARMER']}><OffersInbox /></ProtectedRoute>
            } />
            <Route path="/farmer/auctions" element={
              <ProtectedRoute allowedRoles={['FARMER']}><FarmerAuctions /></ProtectedRoute>
            } />
            <Route path="/farmer/notifications" element={
              <ProtectedRoute allowedRoles={['FARMER']}><FarmerNotifications /></ProtectedRoute>
            } />
            <Route path="/farmer/fpo-membership" element={
              <ProtectedRoute allowedRoles={['FARMER']}><FpoMembership /></ProtectedRoute>
            } />

            {/* Trader portal (placeholder) */}
            <Route path="/trader" element={
              <ProtectedRoute allowedRoles={['TRADER', 'BUYER']}><TraderDashboard /></ProtectedRoute>
            } />

            {/* FPO Admin portal (placeholder) */}
            <Route path="/fpo-admin" element={
              <ProtectedRoute allowedRoles={['FPO_ADMIN']}><FpoAdminDashboard /></ProtectedRoute>
            } />

            {/* 404 */}
            <Route path="*" element={
              <div className="p-6">
                <h1 className="text-2xl font-bold">Page not found</h1>
                <Link to="/" className="text-green-800 underline">Return to KrishiSetu Home</Link>
              </div>
            } />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
