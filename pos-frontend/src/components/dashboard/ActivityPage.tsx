import { useState, useEffect } from 'react';
import api from '../../services/api';
import { RefreshCw } from 'lucide-react';

interface ActivityLog {
  id: number;
  user_id: number;
  restaurant_id?: number;
  action: string;
  details?: string;
  ip_address?: string;
  created_at: string;
  user_name?: string;
  restaurant_name?: string;
}

export default function ActivityPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);

  const load = () => { api.get('/api/activity/logs').then(r => setLogs(r.data)).catch(() => {}); };
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-white">Activity Logs</h3>
        <button onClick={load} className="p-2 bg-gray-800 rounded-lg text-gray-400 hover:text-yellow-500"><RefreshCw size={16} /></button>
      </div>

      <div className="bg-gray-900 rounded-xl border border-yellow-900/30 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-800">
              <th className="text-left text-gray-400 text-sm px-4 py-3">User</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Action</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Details</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Restaurant</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody>
            {logs.map(log => (
              <tr key={log.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                <td className="px-4 py-3 text-white text-sm">{log.user_name || '-'}</td>
                <td className="px-4 py-3 text-yellow-500 text-sm">{log.action}</td>
                <td className="px-4 py-3 text-gray-400 text-sm">{log.details || '-'}</td>
                <td className="px-4 py-3 text-gray-400 text-sm">{log.restaurant_name || '-'}</td>
                <td className="px-4 py-3 text-gray-500 text-sm">{new Date(log.created_at).toLocaleString()}</td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-gray-500">No activity logs</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
