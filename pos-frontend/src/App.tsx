import { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LoginPage from './components/auth/LoginPage';
import RegisterPage from './components/auth/RegisterPage';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import SuperAdminDashboard from './components/dashboard/SuperAdminDashboard';
import RestaurantDashboard from './components/dashboard/RestaurantDashboard';
import POSScreen from './components/pos/POSScreen';
import KitchenDisplay from './components/kitchen/KitchenDisplay';
import TablesPage from './components/tables/TablesPage';
import InventoryPage from './components/inventory/InventoryPage';
import ReceiptsPage from './components/receipts/ReceiptsPage';
import ReportsPage from './components/reports/ReportsPage';
import UsersPage from './components/users/UsersPage';
import SettingsPage from './components/settings/SettingsPage';
import SubscriptionPage from './components/subscriptions/SubscriptionPage';
import OrdersPage from './components/dashboard/OrdersPage';
import ShiftsPage from './components/dashboard/ShiftsPage';
import RestaurantsPage from './components/dashboard/RestaurantsPage';
import ActivityPage from './components/dashboard/ActivityPage';

const PAGE_TITLES: Record<string, string> = {
  dashboard: 'Dashboard',
  pos: 'Point of Sale',
  orders: 'Orders',
  tables: 'Tables',
  kitchen: 'Kitchen Display',
  inventory: 'Inventory',
  users: 'Staff Management',
  reports: 'Reports & Analytics',
  receipts: 'Receipts',
  settings: 'Settings',
  subscriptions: 'Subscriptions',
  payments: 'Payments',
  shifts: 'Shift Reports',
  restaurants: 'Restaurants',
  activity: 'Activity Logs',
};

function AppContent() {
  const { user, loading } = useAuth();
  const [page, setPage] = useState('dashboard');
  const [authPage, setAuthPage] = useState<'login' | 'register'>('login');
  const [expiredRestaurantId, setExpiredRestaurantId] = useState<number | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (expiredRestaurantId) {
    return <SubscriptionPage expiredRestaurantId={expiredRestaurantId} />;
  }

  if (!user) {
    if (authPage === 'register') {
      return <RegisterPage onBack={() => setAuthPage('login')} />;
    }
    return (
      <LoginPage
        onRegister={() => setAuthPage('register')}
        onLicenseExpired={(rid) => setExpiredRestaurantId(rid)}
      />
    );
  }

  // For cashier, default to POS
  const defaultPage = user.role === 'cashier' ? 'pos' : user.role === 'kitchen_staff' ? 'kitchen' : 'dashboard';
  const currentPage = page || defaultPage;

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return user.role === 'super_admin' ? <SuperAdminDashboard /> : <RestaurantDashboard />;
      case 'pos':
        return <POSScreen />;
      case 'orders':
        return <OrdersPage />;
      case 'tables':
        return <TablesPage />;
      case 'kitchen':
        return <KitchenDisplay />;
      case 'inventory':
        return <InventoryPage />;
      case 'users':
        return <UsersPage />;
      case 'reports':
        return <ReportsPage />;
      case 'receipts':
        return <ReceiptsPage />;
      case 'settings':
        return <SettingsPage />;
      case 'subscriptions':
        return <SubscriptionPage />;
      case 'payments':
        return <OrdersPage />;
      case 'shifts':
        return <ShiftsPage />;
      case 'restaurants':
        return <RestaurantsPage />;
      case 'activity':
        return <ActivityPage />;
      default:
        return user.role === 'super_admin' ? <SuperAdminDashboard /> : <RestaurantDashboard />;
    }
  };

  // POS screen takes full width
  if (currentPage === 'pos') {
    return (
      <div className="flex h-screen bg-gray-950">
        <Sidebar active={currentPage} onNavigate={setPage} collapsed={sidebarCollapsed} />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header title="Point of Sale" onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)} />
          <POSScreen />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-950">
      <Sidebar active={currentPage} onNavigate={setPage} collapsed={sidebarCollapsed} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title={PAGE_TITLES[currentPage] || 'Dashboard'} onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)} />
        <main className="flex-1 overflow-y-auto p-6">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App
