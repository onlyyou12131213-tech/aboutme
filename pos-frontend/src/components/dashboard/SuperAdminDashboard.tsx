import { useState, useEffect } from 'react';
import api from '../../services/api';
import { SuperAdminCards } from './DashboardCards';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';

export default function SuperAdminDashboard() {
  const [data, setData] = useState<{
    total_restaurants: number; active_licenses: number; expired_licenses: number;
    monthly_revenue: number; total_orders: number; online_users: number;
    revenue_chart: { month: string; revenue: number }[];
    growth_chart: { month: string; count: number }[];
  } | null>(null);

  useEffect(() => {
    api.get('/api/reports/dashboard/super-admin').then(r => setData(r.data)).catch(() => {});
  }, []);

  if (!data) return <div className="text-gray-400 p-8">Loading...</div>;

  return (
    <div className="space-y-6">
      <SuperAdminCards data={data} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gray-900 rounded-xl border border-yellow-900/30 p-6">
          <h3 className="text-white font-semibold mb-4">Revenue Overview</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.revenue_chart}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="month" stroke="#666" tick={{ fontSize: 12 }} />
              <YAxis stroke="#666" tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #444', borderRadius: '8px' }} />
              <Bar dataKey="revenue" fill="#eab308" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-gray-900 rounded-xl border border-yellow-900/30 p-6">
          <h3 className="text-white font-semibold mb-4">Restaurant Growth</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data.growth_chart}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="month" stroke="#666" tick={{ fontSize: 12 }} />
              <YAxis stroke="#666" tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #444', borderRadius: '8px' }} />
              <Line type="monotone" dataKey="count" stroke="#eab308" strokeWidth={2} dot={{ fill: '#eab308' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
