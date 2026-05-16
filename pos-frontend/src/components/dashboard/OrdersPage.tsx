import { useState, useEffect } from 'react';
import api from '../../services/api';
import { Order } from '../../types';
import { Eye, RefreshCw, ShoppingCart } from 'lucide-react';

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState<Order | null>(null);

  const load = () => {
    const params = statusFilter ? `?status=${statusFilter}` : '';
    api.get(`/api/orders${params}`).then(r => setOrders(r.data)).catch(() => {});
  };
  useEffect(() => { load(); }, [statusFilter]);

  const updateStatus = async (orderId: number, status: string) => {
    await api.put(`/api/orders/${orderId}/status?status=${status}`);
    load();
    if (selected?.id === orderId) {
      api.get(`/api/orders/${orderId}`).then(r => setSelected(r.data)).catch(() => {});
    }
  };

  const statusColors: Record<string, string> = {
    pending: 'bg-yellow-500/20 text-yellow-400',
    preparing: 'bg-blue-500/20 text-blue-400',
    ready: 'bg-green-500/20 text-green-400',
    completed: 'bg-gray-500/20 text-gray-400',
    cancelled: 'bg-red-500/20 text-red-400',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-white">Orders</h3>
        <div className="flex gap-2">
          {['', 'pending', 'preparing', 'ready', 'completed'].map(s => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-sm ${statusFilter === s ? 'bg-yellow-500 text-black' : 'bg-gray-800 text-gray-400'}`}>
              {s || 'All'}
            </button>
          ))}
          <button onClick={load} className="p-2 bg-gray-800 rounded-lg text-gray-400 hover:text-yellow-500">
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      <div className="bg-gray-900 rounded-xl border border-yellow-900/30 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-800">
              <th className="text-left text-gray-400 text-sm px-4 py-3">Invoice</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Type</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Table</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Customer</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Total</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Status</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Date</th>
              <th className="text-right text-gray-400 text-sm px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {orders.map(order => (
              <tr key={order.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                <td className="px-4 py-3 text-yellow-500 text-sm font-mono">{order.invoice_number}</td>
                <td className="px-4 py-3 text-gray-400 text-sm">{order.order_type?.replace('_', ' ')}</td>
                <td className="px-4 py-3 text-white text-sm">{order.table_number || '-'}</td>
                <td className="px-4 py-3 text-white text-sm">{order.customer_name || '-'}</td>
                <td className="px-4 py-3 text-white text-sm font-medium">${order.grand_total?.toFixed(2)}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full ${statusColors[order.status] || 'bg-gray-500/20 text-gray-400'}`}>
                    {order.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-500 text-sm">{new Date(order.created_at).toLocaleString()}</td>
                <td className="px-4 py-3 text-right flex justify-end gap-2">
                  <button onClick={() => { api.get(`/api/orders/${order.id}`).then(r => setSelected(r.data)).catch(() => {}); }}
                    className="text-blue-400 hover:text-blue-300"><Eye size={14} /></button>
                  {order.status === 'pending' && (
                    <button onClick={() => updateStatus(order.id, 'preparing')}
                      className="text-xs bg-blue-500/20 text-blue-400 px-2 py-1 rounded hover:bg-blue-500/30">Start</button>
                  )}
                  {order.status === 'ready' && (
                    <button onClick={() => updateStatus(order.id, 'completed')}
                      className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded hover:bg-green-500/30">Complete</button>
                  )}
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-gray-500">
                  <ShoppingCart size={32} className="mx-auto mb-2 opacity-50" />
                  <p>No orders found</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Order Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={() => setSelected(null)}>
          <div className="bg-gray-900 rounded-xl border border-yellow-900/30 max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-white font-bold text-lg">Order #{selected.invoice_number}</h3>
              <span className={`text-xs px-2 py-1 rounded-full ${statusColors[selected.status]}`}>{selected.status}</span>
            </div>
            <div className="space-y-2 text-sm mb-4">
              <div className="flex justify-between text-gray-400"><span>Type:</span><span className="text-white">{selected.order_type}</span></div>
              {selected.table_number && <div className="flex justify-between text-gray-400"><span>Table:</span><span className="text-white">{selected.table_number}</span></div>}
              {selected.customer_name && <div className="flex justify-between text-gray-400"><span>Customer:</span><span className="text-white">{selected.customer_name}</span></div>}
              <div className="flex justify-between text-gray-400"><span>Date:</span><span className="text-white">{new Date(selected.created_at).toLocaleString()}</span></div>
            </div>
            <div className="border-t border-gray-800 pt-3 space-y-2">
              <p className="text-gray-400 text-sm font-medium">Items:</p>
              {selected.items?.map(item => (
                <div key={item.id} className="flex justify-between text-sm bg-gray-800/50 rounded-lg px-3 py-2">
                  <span className="text-white">{item.quantity}x {item.item_name}</span>
                  <span className="text-yellow-500">${item.total_price?.toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-gray-800 pt-3 mt-3 space-y-1 text-sm">
              <div className="flex justify-between text-gray-400"><span>Subtotal:</span><span>${selected.subtotal?.toFixed(2)}</span></div>
              {selected.discount > 0 && <div className="flex justify-between text-red-400"><span>Discount:</span><span>-${selected.discount?.toFixed(2)}</span></div>}
              {selected.tax > 0 && <div className="flex justify-between text-gray-400"><span>Tax:</span><span>${selected.tax?.toFixed(2)}</span></div>}
              <div className="flex justify-between text-white font-bold text-lg pt-2 border-t border-gray-700">
                <span>Total:</span><span className="text-yellow-500">${selected.grand_total?.toFixed(2)}</span>
              </div>
            </div>
            <button onClick={() => setSelected(null)} className="w-full mt-4 bg-gray-800 text-gray-300 py-2 rounded-lg hover:bg-gray-700">Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
