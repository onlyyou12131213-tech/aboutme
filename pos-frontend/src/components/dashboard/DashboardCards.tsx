import { DollarSign, ShoppingCart, Users, Store, Key, AlertTriangle, ChefHat, UtensilsCrossed, Package, TrendingUp } from 'lucide-react';
import { ReactNode } from 'react';

interface CardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  color?: string;
  subtitle?: string;
}

function DashCard({ title, value, icon, color = 'yellow', subtitle }: CardProps) {
  const colorMap: Record<string, string> = {
    yellow: 'from-yellow-500/20 to-yellow-600/5 border-yellow-500/30 text-yellow-500',
    green: 'from-green-500/20 to-green-600/5 border-green-500/30 text-green-500',
    blue: 'from-blue-500/20 to-blue-600/5 border-blue-500/30 text-blue-500',
    red: 'from-red-500/20 to-red-600/5 border-red-500/30 text-red-500',
    purple: 'from-purple-500/20 to-purple-600/5 border-purple-500/30 text-purple-500',
    orange: 'from-orange-500/20 to-orange-600/5 border-orange-500/30 text-orange-500',
  };
  return (
    <div className={`bg-gradient-to-br ${colorMap[color]} border rounded-xl p-5`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-400 text-sm">{title}</p>
          <p className="text-2xl font-bold text-white mt-1">{value}</p>
          {subtitle && <p className="text-gray-500 text-xs mt-1">{subtitle}</p>}
        </div>
        <div className={`${colorMap[color].split(' ').pop()} opacity-80`}>{icon}</div>
      </div>
    </div>
  );
}

interface SuperAdminData {
  total_restaurants: number;
  active_licenses: number;
  expired_licenses: number;
  monthly_revenue: number;
  total_orders: number;
  online_users: number;
}

interface RestaurantData {
  today_sales: number;
  weekly_revenue: number;
  monthly_revenue: number;
  active_orders: number;
  active_tables: number;
  kitchen_pending: number;
  low_stock_alerts: number;
  staff_online: number;
}

export function SuperAdminCards({ data }: { data: SuperAdminData }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      <DashCard title="Total Restaurants" value={data.total_restaurants} icon={<Store size={28} />} color="yellow" />
      <DashCard title="Active Licenses" value={data.active_licenses} icon={<Key size={28} />} color="green" />
      <DashCard title="Expired Licenses" value={data.expired_licenses} icon={<AlertTriangle size={28} />} color="red" />
      <DashCard title="Monthly Revenue" value={`$${data.monthly_revenue.toFixed(0)}`} icon={<DollarSign size={28} />} color="blue" />
      <DashCard title="Total Orders" value={data.total_orders} icon={<ShoppingCart size={28} />} color="purple" />
      <DashCard title="Online Users" value={data.online_users} icon={<Users size={28} />} color="orange" />
    </div>
  );
}

export function RestaurantCards({ data }: { data: RestaurantData }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <DashCard title="Today Sales" value={`$${data.today_sales.toFixed(2)}`} icon={<DollarSign size={28} />} color="yellow" />
      <DashCard title="Weekly Revenue" value={`$${data.weekly_revenue.toFixed(2)}`} icon={<TrendingUp size={28} />} color="green" />
      <DashCard title="Monthly Revenue" value={`$${data.monthly_revenue.toFixed(2)}`} icon={<DollarSign size={28} />} color="blue" />
      <DashCard title="Active Orders" value={data.active_orders} icon={<ShoppingCart size={28} />} color="purple" />
      <DashCard title="Active Tables" value={data.active_tables} icon={<UtensilsCrossed size={28} />} color="orange" />
      <DashCard title="Kitchen Pending" value={data.kitchen_pending} icon={<ChefHat size={28} />} color="red" />
      <DashCard title="Low Stock" value={data.low_stock_alerts} icon={<Package size={28} />} color="red" />
      <DashCard title="Staff Online" value={data.staff_online} icon={<Users size={28} />} color="green" />
    </div>
  );
}

export { DashCard };
