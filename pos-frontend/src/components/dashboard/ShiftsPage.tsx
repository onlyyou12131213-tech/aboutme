import { useState, useEffect } from 'react';
import api from '../../services/api';
import { Shift } from '../../types';
import { Clock, Play, Square } from 'lucide-react';

export default function ShiftsPage() {
  const [currentShift, setCurrentShift] = useState<{ active: boolean } & Partial<Shift>>({ active: false });
  const [history, setHistory] = useState<Shift[]>([]);
  const [openingCash, setOpeningCash] = useState('');
  const [closingCash, setClosingCash] = useState('');

  const load = () => {
    api.get('/api/shifts/current').then(r => setCurrentShift(r.data)).catch(() => {});
    api.get('/api/shifts/history').then(r => setHistory(r.data)).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const openShift = async () => {
    await api.post('/api/shifts/open', { opening_cash: parseFloat(openingCash) || 0 });
    setOpeningCash('');
    load();
  };

  const closeShift = async () => {
    const res = await api.post('/api/shifts/close', { closing_cash: parseFloat(closingCash) || 0 });
    setClosingCash('');
    alert(`Shift closed!\nTotal Sales: $${res.data.total_sales}\nTotal Orders: ${res.data.total_orders}`);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="bg-gray-900 rounded-xl border border-yellow-900/30 p-6">
        <h3 className="text-white font-semibold text-lg mb-4">Current Shift</h3>
        {currentShift.active ? (
          <div className="space-y-4">
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 flex items-center gap-3">
              <Clock size={20} className="text-green-400" />
              <div>
                <p className="text-white font-medium">Shift is Open</p>
                <p className="text-gray-400 text-sm">Started: {currentShift.start_time ? new Date(currentShift.start_time).toLocaleString() : '-'}</p>
                <p className="text-gray-400 text-sm">Opening Cash: ${currentShift.opening_cash?.toFixed(2)}</p>
              </div>
            </div>
            <div className="flex gap-3 items-end">
              <div className="flex-1">
                <label className="text-gray-400 text-sm block mb-1">Closing Cash</label>
                <input type="number" placeholder="0.00" value={closingCash} onChange={e => setClosingCash(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white" />
              </div>
              <button onClick={closeShift} className="flex items-center gap-2 bg-red-500 text-white px-6 py-2 rounded-lg font-medium hover:bg-red-400">
                <Square size={16} /> Close Shift
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-gray-800 rounded-lg p-4 flex items-center gap-3">
              <Clock size={20} className="text-gray-500" />
              <p className="text-gray-400">No active shift</p>
            </div>
            <div className="flex gap-3 items-end">
              <div className="flex-1">
                <label className="text-gray-400 text-sm block mb-1">Opening Cash</label>
                <input type="number" placeholder="0.00" value={openingCash} onChange={e => setOpeningCash(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white" />
              </div>
              <button onClick={openShift} className="flex items-center gap-2 bg-green-500 text-white px-6 py-2 rounded-lg font-medium hover:bg-green-400">
                <Play size={16} /> Open Shift
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="bg-gray-900 rounded-xl border border-yellow-900/30 overflow-hidden">
        <div className="p-4 border-b border-gray-800">
          <h3 className="text-white font-semibold">Shift History</h3>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-800">
              <th className="text-left text-gray-400 text-sm px-4 py-3">Staff</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Start</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">End</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Opening</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Closing</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Sales</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Orders</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {history.map(s => (
              <tr key={s.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                <td className="px-4 py-3 text-white text-sm">{s.user_name}</td>
                <td className="px-4 py-3 text-gray-400 text-sm">{new Date(s.start_time).toLocaleString()}</td>
                <td className="px-4 py-3 text-gray-400 text-sm">{s.end_time ? new Date(s.end_time).toLocaleString() : '-'}</td>
                <td className="px-4 py-3 text-white text-sm">${s.opening_cash?.toFixed(2)}</td>
                <td className="px-4 py-3 text-white text-sm">${s.closing_cash?.toFixed(2)}</td>
                <td className="px-4 py-3 text-yellow-500 text-sm font-medium">${s.total_sales?.toFixed(2)}</td>
                <td className="px-4 py-3 text-white text-sm">{s.total_orders}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full ${s.status === 'open' ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}`}>
                    {s.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
