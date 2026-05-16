import { useState, useEffect } from 'react';
import api from '../../services/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from 'recharts';

export default function ReportsPage() {
  const [tab, setTab] = useState('daily');
  const [daily, setDaily] = useState({ total_orders: 0, total_sales: 0, total_tax: 0, total_discount: 0 });
  const [weekly, setWeekly] = useState<{ date: string; orders: number; sales: number }[]>([]);
  const [monthly, setMonthly] = useState<{ month: string; orders: number; revenue: number }[]>([]);
  const [bestSelling, setBestSelling] = useState<{ name: string; total_qty: number; total_revenue: number }[]>([]);
  const [paymentAnalytics, setPaymentAnalytics] = useState<{ payment_method: string; count: number; total: number }[]>([]);
  const [profitLoss, setProfitLoss] = useState({ revenue: 0, expenses: 0, profit: 0 });

  useEffect(() => {
    api.get('/api/reports/daily-sales').then(r => setDaily(r.data)).catch(() => {});
    api.get('/api/reports/weekly-sales').then(r => setWeekly(r.data)).catch(() => {});
    api.get('/api/reports/monthly-revenue').then(r => setMonthly(r.data)).catch(() => {});
    api.get('/api/reports/best-selling').then(r => setBestSelling(r.data)).catch(() => {});
    api.get('/api/reports/payment-analytics').then(r => setPaymentAnalytics(r.data)).catch(() => {});
    api.get('/api/reports/profit-loss').then(r => setProfitLoss(r.data)).catch(() => {});
  }, []);

  const COLORS = ['#eab308', '#22c55e', '#3b82f6', '#a855f7', '#ef4444', '#f97316'];

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        {['daily', 'weekly', 'monthly', 'analytics'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === t ? 'bg-yellow-500 text-black' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'daily' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4">
              <p className="text-gray-400 text-sm">Today Orders</p>
              <p className="text-2xl font-bold text-white">{daily.total_orders}</p>
            </div>
            <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4">
              <p className="text-gray-400 text-sm">Today Sales</p>
              <p className="text-2xl font-bold text-white">${daily.total_sales.toFixed(2)}</p>
            </div>
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
              <p className="text-gray-400 text-sm">Tax Collected</p>
              <p className="text-2xl font-bold text-white">${daily.total_tax.toFixed(2)}</p>
            </div>
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
              <p className="text-gray-400 text-sm">Discounts</p>
              <p className="text-2xl font-bold text-white">${daily.total_discount.toFixed(2)}</p>
            </div>
          </div>

          <div className="bg-gray-900 rounded-xl border border-yellow-900/30 p-6">
            <h3 className="text-white font-semibold mb-4">Profit & Loss (30 Days)</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-center">
                <p className="text-gray-400 text-sm">Revenue</p>
                <p className="text-2xl font-bold text-green-400">${profitLoss.revenue.toFixed(2)}</p>
              </div>
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-center">
                <p className="text-gray-400 text-sm">Expenses</p>
                <p className="text-2xl font-bold text-red-400">${profitLoss.expenses.toFixed(2)}</p>
              </div>
              <div className={`${profitLoss.profit >= 0 ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30'} border rounded-xl p-4 text-center`}>
                <p className="text-gray-400 text-sm">Net Profit</p>
                <p className={`text-2xl font-bold ${profitLoss.profit >= 0 ? 'text-green-400' : 'text-red-400'}`}>${profitLoss.profit.toFixed(2)}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'weekly' && (
        <div className="bg-gray-900 rounded-xl border border-yellow-900/30 p-6">
          <h3 className="text-white font-semibold mb-4">Weekly Sales</h3>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={weekly}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="date" stroke="#666" tick={{ fontSize: 12 }} />
              <YAxis stroke="#666" tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #444', borderRadius: '8px' }} />
              <Bar dataKey="sales" fill="#eab308" radius={[4, 4, 0, 0]} name="Sales ($)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {tab === 'monthly' && (
        <div className="bg-gray-900 rounded-xl border border-yellow-900/30 p-6">
          <h3 className="text-white font-semibold mb-4">Monthly Revenue</h3>
          <ResponsiveContainer width="100%" height={400}>
            <AreaChart data={monthly}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="month" stroke="#666" tick={{ fontSize: 12 }} />
              <YAxis stroke="#666" tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #444', borderRadius: '8px' }} />
              <Area type="monotone" dataKey="revenue" stroke="#eab308" fill="#eab308" fillOpacity={0.15} strokeWidth={2} name="Revenue ($)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {tab === 'analytics' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-gray-900 rounded-xl border border-yellow-900/30 p-6">
            <h3 className="text-white font-semibold mb-4">Best Selling Items</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={bestSelling} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis type="number" stroke="#666" />
                <YAxis type="category" dataKey="name" stroke="#666" width={100} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #444', borderRadius: '8px' }} />
                <Bar dataKey="total_qty" fill="#eab308" radius={[0, 4, 4, 0]} name="Qty Sold" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-gray-900 rounded-xl border border-yellow-900/30 p-6">
            <h3 className="text-white font-semibold mb-4">Payment Methods</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={paymentAnalytics} dataKey="total" nameKey="payment_method" cx="50%" cy="50%" outerRadius={100} label={({ payment_method, percent }) => `${payment_method} ${(percent * 100).toFixed(0)}%`}>
                  {paymentAnalytics.map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #444', borderRadius: '8px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
