import { useAuth } from '../../contexts/AuthContext';
import {
  LayoutDashboard, ShoppingCart, UtensilsCrossed, ChefHat, Package,
  Users, BarChart3, Receipt, Settings, LogOut, CreditCard,
  Store, Key, Activity, Clock, ClipboardList, Coffee
} from 'lucide-react';

interface SidebarProps {
  active: string;
  onNavigate: (page: string) => void;
  collapsed?: boolean;
}

const MENU_CONFIG: Record<string, { label: string; icon: React.ReactNode; items: { key: string; label: string; icon: React.ReactNode }[] }> = {
  super_admin: {
    label: 'Super Admin',
    icon: <Store size={20} />,
    items: [
      { key: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
      { key: 'restaurants', label: 'Restaurants', icon: <Store size={20} /> },
      { key: 'users', label: 'Users', icon: <Users size={20} /> },
      { key: 'subscriptions', label: 'Subscriptions', icon: <Key size={20} /> },
      { key: 'reports', label: 'Reports', icon: <BarChart3 size={20} /> },
      { key: 'activity', label: 'Activity Logs', icon: <Activity size={20} /> },
      { key: 'settings', label: 'Settings', icon: <Settings size={20} /> },
    ],
  },
  restaurant_owner: {
    label: 'Restaurant Owner',
    icon: <Coffee size={20} />,
    items: [
      { key: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
      { key: 'pos', label: 'POS', icon: <ShoppingCart size={20} /> },
      { key: 'orders', label: 'Orders', icon: <ClipboardList size={20} /> },
      { key: 'tables', label: 'Tables', icon: <UtensilsCrossed size={20} /> },
      { key: 'kitchen', label: 'Kitchen', icon: <ChefHat size={20} /> },
      { key: 'inventory', label: 'Inventory', icon: <Package size={20} /> },
      { key: 'users', label: 'Staff', icon: <Users size={20} /> },
      { key: 'reports', label: 'Reports', icon: <BarChart3 size={20} /> },
      { key: 'receipts', label: 'Receipts', icon: <Receipt size={20} /> },
      { key: 'settings', label: 'Settings', icon: <Settings size={20} /> },
    ],
  },
  manager: {
    label: 'Manager',
    icon: <Users size={20} />,
    items: [
      { key: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
      { key: 'orders', label: 'Orders', icon: <ClipboardList size={20} /> },
      { key: 'kitchen', label: 'Kitchen', icon: <ChefHat size={20} /> },
      { key: 'users', label: 'Staff', icon: <Users size={20} /> },
      { key: 'reports', label: 'Reports', icon: <BarChart3 size={20} /> },
    ],
  },
  cashier: {
    label: 'Cashier',
    icon: <CreditCard size={20} />,
    items: [
      { key: 'pos', label: 'POS', icon: <ShoppingCart size={20} /> },
      { key: 'payments', label: 'Payments', icon: <CreditCard size={20} /> },
      { key: 'receipts', label: 'Receipts', icon: <Receipt size={20} /> },
      { key: 'shifts', label: 'Shift Reports', icon: <Clock size={20} /> },
    ],
  },
  waiter: {
    label: 'Waiter',
    icon: <UtensilsCrossed size={20} />,
    items: [
      { key: 'tables', label: 'Tables', icon: <UtensilsCrossed size={20} /> },
      { key: 'orders', label: 'Orders', icon: <ClipboardList size={20} /> },
      { key: 'pos', label: 'New Order', icon: <ShoppingCart size={20} /> },
    ],
  },
  kitchen_staff: {
    label: 'Kitchen Staff',
    icon: <ChefHat size={20} />,
    items: [
      { key: 'kitchen', label: 'Kitchen Orders', icon: <ChefHat size={20} /> },
    ],
  },
};

export default function Sidebar({ active, onNavigate, collapsed }: SidebarProps) {
  const { user, logout } = useAuth();
  const role = user?.role || 'cashier';
  const menu = MENU_CONFIG[role] || MENU_CONFIG.cashier;

  return (
    <div className={`bg-gray-950 border-r border-yellow-900/30 h-screen flex flex-col transition-all duration-300 ${collapsed ? 'w-16' : 'w-64'}`}>
      <div className="p-4 border-b border-yellow-900/30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-yellow-500 to-yellow-700 rounded-xl flex items-center justify-center flex-shrink-0">
            <ShoppingCart size={20} className="text-black" />
          </div>
          {!collapsed && (
            <div>
              <h1 className="text-yellow-500 font-bold text-lg leading-tight">POS PRO</h1>
              <p className="text-gray-500 text-xs">{menu.label}</p>
            </div>
          )}
        </div>
      </div>

      <nav className="flex-1 py-4 overflow-y-auto">
        {menu.items.map((item) => (
          <button
            key={item.key}
            onClick={() => onNavigate(item.key)}
            className={`w-full flex items-center gap-3 px-4 py-3 text-sm transition-all duration-200 ${
              active === item.key
                ? 'bg-yellow-500/10 text-yellow-500 border-r-2 border-yellow-500'
                : 'text-gray-400 hover:bg-gray-900 hover:text-gray-200'
            }`}
          >
            {item.icon}
            {!collapsed && <span>{item.label}</span>}
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-yellow-900/30">
        {!collapsed && user && (
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 bg-yellow-600 rounded-full flex items-center justify-center text-black font-bold text-sm">
              {user.full_name?.[0] || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-gray-300 text-sm truncate">{user.full_name}</p>
              <p className="text-gray-600 text-xs">{role.replace('_', ' ')}</p>
            </div>
          </div>
        )}
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
        >
          <LogOut size={18} />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  );
}
