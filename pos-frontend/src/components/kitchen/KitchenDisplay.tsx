import { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import { KitchenOrder } from '../../types';
import { ChefHat, Clock, AlertTriangle, CheckCircle, Play } from 'lucide-react';

export default function KitchenDisplay() {
  const [orders, setOrders] = useState<KitchenOrder[]>([]);
  const [stats, setStats] = useState({ new_orders: 0, preparing: 0, ready: 0, completed: 0 });

  const loadOrders = useCallback(() => {
    api.get('/api/kitchen/orders').then(r => setOrders(r.data)).catch(() => {});
    api.get('/api/kitchen/stats').then(r => setStats(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    loadOrders();
    const interval = setInterval(loadOrders, 5000);
    return () => clearInterval(interval);
  }, [loadOrders]);

  const updateStatus = async (kitchenOrderId: number, status: string) => {
    await api.put(`/api/kitchen/orders/${kitchenOrderId}/status?status=${status}`);
    loadOrders();
  };

  const getTimeSince = (dateStr: string) => {
    const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
    if (diff < 1) return 'Just now';
    if (diff < 60) return `${diff}m ago`;
    return `${Math.floor(diff / 60)}h ${diff % 60}m`;
  };

  const statusColors: Record<string, string> = {
    new: 'border-blue-500/50 bg-blue-500/5',
    preparing: 'border-yellow-500/50 bg-yellow-500/5',
    ready: 'border-green-500/50 bg-green-500/5',
  };

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4 text-center">
          <p className="text-blue-400 text-sm">New</p>
          <p className="text-3xl font-bold text-white">{stats.new_orders}</p>
        </div>
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 text-center">
          <p className="text-yellow-400 text-sm">Preparing</p>
          <p className="text-3xl font-bold text-white">{stats.preparing}</p>
        </div>
        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-center">
          <p className="text-green-400 text-sm">Ready</p>
          <p className="text-3xl font-bold text-white">{stats.ready}</p>
        </div>
        <div className="bg-gray-500/10 border border-gray-500/30 rounded-xl p-4 text-center">
          <p className="text-gray-400 text-sm">Completed</p>
          <p className="text-3xl font-bold text-white">{stats.completed}</p>
        </div>
      </div>

      {/* Orders Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {orders.map(order => (
          <div key={order.order_id} className={`rounded-xl border p-4 ${statusColors[order.items[0]?.status] || 'border-gray-700 bg-gray-900'}`}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                {order.table_number ? (
                  <span className="bg-yellow-500 text-black font-bold px-3 py-1 rounded-lg text-sm">
                    Table {order.table_number}
                  </span>
                ) : (
                  <span className="bg-gray-700 text-gray-300 px-3 py-1 rounded-lg text-sm">
                    {order.order_type?.replace('_', ' ')}
                  </span>
                )}
                <span className="text-gray-500 text-xs">{order.invoice_number}</span>
              </div>
              <div className="flex items-center gap-1 text-gray-500 text-xs">
                <Clock size={12} />
                {getTimeSince(order.created_at)}
              </div>
            </div>

            {order.customer_note && (
              <div className="bg-orange-500/10 border border-orange-500/30 rounded-lg px-3 py-2 mb-3">
                <p className="text-orange-400 text-xs flex items-center gap-1">
                  <AlertTriangle size={12} /> {order.customer_note}
                </p>
              </div>
            )}

            <div className="space-y-2">
              {order.items.map(item => (
                <div key={item.id} className="flex items-center justify-between bg-gray-800/50 rounded-lg px-3 py-2">
                  <div className="flex-1">
                    <p className="text-white text-sm font-medium">
                      <span className="text-yellow-500 font-bold mr-1">{item.quantity}x</span>
                      {item.item_name}
                    </p>
                    {item.notes && <p className="text-gray-500 text-xs mt-0.5">Note: {item.notes}</p>}
                    {item.variant && <p className="text-gray-500 text-xs">Variant: {item.variant}</p>}
                  </div>
                  <div className="flex gap-1">
                    {item.status === 'new' && (
                      <button
                        onClick={() => updateStatus(item.id, 'preparing')}
                        className="p-1.5 bg-yellow-500/20 text-yellow-500 rounded-lg hover:bg-yellow-500/30"
                        title="Start preparing"
                      >
                        <Play size={14} />
                      </button>
                    )}
                    {item.status === 'preparing' && (
                      <button
                        onClick={() => updateStatus(item.id, 'ready')}
                        className="p-1.5 bg-green-500/20 text-green-500 rounded-lg hover:bg-green-500/30"
                        title="Mark ready"
                      >
                        <CheckCircle size={14} />
                      </button>
                    )}
                    {item.status === 'ready' && (
                      <button
                        onClick={() => updateStatus(item.id, 'completed')}
                        className="p-1.5 bg-gray-500/20 text-gray-400 rounded-lg hover:bg-gray-500/30"
                        title="Complete"
                      >
                        <CheckCircle size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
        {orders.length === 0 && (
          <div className="col-span-full text-center py-16">
            <ChefHat size={48} className="mx-auto text-gray-600 mb-4" />
            <p className="text-gray-500 text-lg">No kitchen orders</p>
            <p className="text-gray-600 text-sm">Orders will appear here in real-time</p>
          </div>
        )}
      </div>
    </div>
  );
}
