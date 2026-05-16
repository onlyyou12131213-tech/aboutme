import { useState, useEffect } from 'react';
import api from '../../services/api';
import { TableInfo } from '../../types';
import { Plus, Users, Trash2, X } from 'lucide-react';

export default function TablesPage() {
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ table_number: '', capacity: 4, floor: 'Main' });

  const load = () => { api.get('/api/tables').then(r => setTables(r.data)).catch(() => {}); };
  useEffect(() => { load(); }, []);

  const addTable = async () => {
    await api.post('/api/tables', form);
    setForm({ table_number: '', capacity: 4, floor: 'Main' });
    setShowAdd(false);
    load();
  };

  const deleteTable = async (id: number) => {
    if (confirm('Delete this table?')) {
      await api.delete(`/api/tables/${id}`);
      load();
    }
  };

  const updateStatus = async (id: number, status: string) => {
    await api.post(`/api/tables/${id}/status?status=${status}`);
    load();
  };

  const statusColors: Record<string, string> = {
    available: 'border-green-500/50 bg-green-500/5 hover:bg-green-500/10',
    occupied: 'border-red-500/50 bg-red-500/5',
    reserved: 'border-blue-500/50 bg-blue-500/5',
    merged: 'border-purple-500/50 bg-purple-500/5',
  };

  const statusBadgeColors: Record<string, string> = {
    available: 'bg-green-500/20 text-green-400',
    occupied: 'bg-red-500/20 text-red-400',
    reserved: 'bg-blue-500/20 text-blue-400',
    merged: 'bg-purple-500/20 text-purple-400',
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-white">Tables Management</h3>
        <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 bg-yellow-500 text-black px-4 py-2 rounded-lg font-medium hover:bg-yellow-400">
          <Plus size={16} /> Add Table
        </button>
      </div>

      {showAdd && (
        <div className="bg-gray-900 border border-yellow-900/30 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-white font-medium">Add New Table</h4>
            <button onClick={() => setShowAdd(false)} className="text-gray-400 hover:text-white"><X size={18} /></button>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <input placeholder="Table Number" value={form.table_number} onChange={e => setForm({ ...form, table_number: e.target.value })}
              className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
            <input type="number" placeholder="Capacity" value={form.capacity} onChange={e => setForm({ ...form, capacity: parseInt(e.target.value) })}
              className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
            <input placeholder="Floor" value={form.floor} onChange={e => setForm({ ...form, floor: e.target.value })}
              className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
          </div>
          <button onClick={addTable} className="mt-3 bg-yellow-500 text-black px-4 py-2 rounded-lg font-medium hover:bg-yellow-400">
            Save Table
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        {tables.map(table => (
          <div key={table.id} className={`rounded-xl border p-4 transition-all ${statusColors[table.status]}`}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-2xl font-bold text-white">{table.table_number}</span>
              <button onClick={() => deleteTable(table.id)} className="text-gray-500 hover:text-red-400">
                <Trash2 size={14} />
              </button>
            </div>
            <div className="flex items-center gap-1 text-gray-400 text-sm mb-2">
              <Users size={14} /> {table.capacity} seats
            </div>
            <div className="flex items-center gap-1 text-gray-500 text-xs mb-3">
              Floor: {table.floor}
            </div>
            <span className={`text-xs px-2 py-1 rounded-full ${statusBadgeColors[table.status]}`}>
              {table.status}
            </span>
            {table.status === 'occupied' && (
              <button onClick={() => updateStatus(table.id, 'available')}
                className="w-full mt-2 text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded-lg hover:bg-green-500/30">
                Free Table
              </button>
            )}
            {table.active_orders !== undefined && table.active_orders > 0 && (
              <p className="text-yellow-500 text-xs mt-2">{table.active_orders} active order(s)</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
