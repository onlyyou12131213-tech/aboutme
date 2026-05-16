import { useState, useEffect } from 'react';
import api from '../../services/api';
import { RestaurantCards } from './DashboardCards';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

export default function RestaurantDashboard() {
  const [data, setData] = useState<{
    today_sales: number; weekly_revenue: number; monthly_revenue: number;
    active_orders: number; active_tables: number; kitchen_pending: number;
    low_stock_alerts: number; staff_online: number;
    sales_chart: { date: string; sales: number }[];
  } | null>(null);
  const [bestSelling, setBestSelling] = useState<{ name: string; total_qty: number; total_revenue: number }[]>([]);

  useEffect(() => {
    api.get('/api/reports/dashboard/restaurant').then(r => setData(r.data)).catch(() => {});
    api.get('/api/reports/best-selling').then(r => setBestSelling(r.data)).catch(() => {});
  }, []);

  if (!data) return <div className="text-gray-400 p-8">Loading...</div>;

  return (
    <div className="space-y-6">
      <RestaurantCards data={data} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gray-900 rounded-xl border border-yellow-900/30 p-6">
          <h3 className="text-white font-semibold mb-4">Sales Analytics (30 Days)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={data.sales_chart}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="date" stroke="#666" tick={{ fontSize: 11 }} />
              <YAxis stroke="#666" tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #444', borderRadius: '8px' }} />
              <Area type="monotone" dataKey="sales" stroke="#eab308" fill="#eab308" fillOpacity={0.15} strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-gray-900 rounded-xl border border-yellow-900/30 p-6">
          <h3 className="text-white font-semibold mb-4">Best Selling Items</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={bestSelling} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis type="number" stroke="#666" tick={{ fontSize: 12 }} />
              <YAxis type="category" dataKey="name" stroke="#666" tick={{ fontSize: 11 }} width={100} />
              <Tooltip contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #444', borderRadius: '8px' }} />
              <Bar dataKey="total_qty" fill="#eab308" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
