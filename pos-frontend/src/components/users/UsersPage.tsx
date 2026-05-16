import { useState, useEffect } from 'react';
import api from '../../services/api';
import { User } from '../../types';
import { Plus, X, UserCheck, UserX } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ username: '', email: '', password: '', full_name: '', phone: '', role: 'cashier' });

  const load = () => { api.get('/api/users').then(r => setUsers(r.data)).catch(() => {}); };
  useEffect(() => { load(); }, []);

  const addUser = async () => {
    try {
      await api.post('/api/users', form);
      setForm({ username: '', email: '', password: '', full_name: '', phone: '', role: 'cashier' });
      setShowAdd(false);
      load();
    } catch {
      alert('Failed to create user');
    }
  };

  const toggleActive = async (userId: number, isActive: number) => {
    await api.put(`/api/users/${userId}`, { is_active: isActive ? 0 : 1 });
    load();
  };

  const roles = currentUser?.role === 'super_admin'
    ? ['super_admin', 'restaurant_owner', 'manager', 'cashier', 'waiter', 'kitchen_staff']
    : ['manager', 'cashier', 'waiter', 'kitchen_staff'];

  const roleBadgeColors: Record<string, string> = {
    super_admin: 'bg-red-500/20 text-red-400',
    restaurant_owner: 'bg-yellow-500/20 text-yellow-400',
    manager: 'bg-blue-500/20 text-blue-400',
    cashier: 'bg-green-500/20 text-green-400',
    waiter: 'bg-purple-500/20 text-purple-400',
    kitchen_staff: 'bg-orange-500/20 text-orange-400',
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-white">
          {currentUser?.role === 'super_admin' ? 'All Users' : 'Staff Management'}
        </h3>
        <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 bg-yellow-500 text-black px-4 py-2 rounded-lg font-medium hover:bg-yellow-400">
          <Plus size={16} /> Add {currentUser?.role === 'super_admin' ? 'User' : 'Staff'}
        </button>
      </div>

      {showAdd && (
        <div className="bg-gray-900 border border-yellow-900/30 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-white font-medium">Add New User</h4>
            <button onClick={() => setShowAdd(false)} className="text-gray-400 hover:text-white"><X size={18} /></button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <input placeholder="Full Name" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })}
              className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
            <input placeholder="Username" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })}
              className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
            <input type="email" placeholder="Email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
              className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
            <input type="password" placeholder="Password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}
              className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
            <input placeholder="Phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}
              className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
            <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}
              className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm">
              {roles.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
            </select>
          </div>
          <button onClick={addUser} className="mt-3 bg-yellow-500 text-black px-4 py-2 rounded-lg font-medium hover:bg-yellow-400">
            Create User
          </button>
        </div>
      )}

      <div className="bg-gray-900 rounded-xl border border-yellow-900/30 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-800">
              <th className="text-left text-gray-400 text-sm px-4 py-3">Name</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Username</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Role</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Status</th>
              {currentUser?.role === 'super_admin' && <th className="text-left text-gray-400 text-sm px-4 py-3">Restaurant</th>}
              <th className="text-right text-gray-400 text-sm px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-yellow-600 rounded-full flex items-center justify-center text-black font-bold text-sm">
                      {u.full_name?.[0] || 'U'}
                    </div>
                    <div>
                      <p className="text-white text-sm font-medium">{u.full_name}</p>
                      <p className="text-gray-500 text-xs">{u.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-gray-400 text-sm">{u.username}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full ${roleBadgeColors[u.role] || 'bg-gray-500/20 text-gray-400'}`}>
                    {u.role?.replace('_', ' ')}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    {u.is_online ? (
                      <span className="flex items-center gap-1 text-green-400 text-xs"><span className="w-2 h-2 bg-green-400 rounded-full" /> Online</span>
                    ) : (
                      <span className="text-gray-500 text-xs">Offline</span>
                    )}
                  </div>
                </td>
                {currentUser?.role === 'super_admin' && (
                  <td className="px-4 py-3 text-gray-400 text-sm">{u.restaurant_name || '-'}</td>
                )}
                <td className="px-4 py-3 text-right">
                  <button onClick={() => toggleActive(u.id, u.is_active)}
                    className={`text-sm ${u.is_active ? 'text-red-400 hover:text-red-300' : 'text-green-400 hover:text-green-300'}`}>
                    {u.is_active ? <UserX size={16} /> : <UserCheck size={16} />}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
