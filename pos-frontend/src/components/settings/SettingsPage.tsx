import { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { Restaurant } from '../../types';
import { Save, Upload, Store, Receipt as ReceiptIcon, Lock } from 'lucide-react';

export default function SettingsPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<'profile' | 'receipt' | 'password' | 'menu'>('profile');
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [passwordForm, setPasswordForm] = useState({ old_password: '', new_password: '', confirm: '' });

  // Menu management
  const [categories, setCategories] = useState<{ id: number; name: string; icon: string }[]>([]);
  const [menuItems, setMenuItems] = useState<{ id: number; name: string; price: number; category_id: number; category_name: string; is_available: number }[]>([]);
  const [newCat, setNewCat] = useState({ name: '', icon: '' });
  const [newItem, setNewItem] = useState({ name: '', price: 0, category_id: 0, description: '' });

  useEffect(() => {
    if (user?.restaurant_id) {
      api.get(`/api/restaurants/${user.restaurant_id}`).then(r => setRestaurant(r.data)).catch(() => {});
    }
    api.get('/api/menu/categories').then(r => setCategories(r.data)).catch(() => {});
    api.get('/api/menu/items').then(r => setMenuItems(r.data)).catch(() => {});
  }, [user]);

  const saveRestaurant = async () => {
    if (!restaurant) return;
    setSaving(true);
    try {
      await api.put(`/api/restaurants/${restaurant.id}`, restaurant);
      setMsg('Settings saved!');
      setTimeout(() => setMsg(''), 3000);
    } catch { setMsg('Failed to save'); }
    setSaving(false);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !restaurant) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await api.post(`/api/restaurants/${restaurant.id}/logo`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setRestaurant({ ...restaurant, logo: res.data.logo });
      setMsg('Logo uploaded!');
      setTimeout(() => setMsg(''), 3000);
    } catch { setMsg('Failed to upload logo'); }
  };

  const changePassword = async () => {
    if (passwordForm.new_password !== passwordForm.confirm) { setMsg('Passwords do not match'); return; }
    try {
      await api.post('/api/auth/change-password', { old_password: passwordForm.old_password, new_password: passwordForm.new_password });
      setMsg('Password changed!');
      setPasswordForm({ old_password: '', new_password: '', confirm: '' });
      setTimeout(() => setMsg(''), 3000);
    } catch { setMsg('Failed to change password'); }
  };

  const addCategory = async () => {
    if (!newCat.name) return;
    await api.post('/api/menu/categories', newCat);
    setNewCat({ name: '', icon: '' });
    api.get('/api/menu/categories').then(r => setCategories(r.data)).catch(() => {});
  };

  const addMenuItem = async () => {
    if (!newItem.name || !newItem.price) return;
    await api.post('/api/menu/items', newItem);
    setNewItem({ name: '', price: 0, category_id: 0, description: '' });
    api.get('/api/menu/items').then(r => setMenuItems(r.data)).catch(() => {});
  };

  const deleteMenuItem = async (id: number) => {
    if (confirm('Delete this item?')) {
      await api.delete(`/api/menu/items/${id}`);
      api.get('/api/menu/items').then(r => setMenuItems(r.data)).catch(() => {});
    }
  };

  const tabs = user?.role === 'super_admin'
    ? [{ key: 'password', label: 'Password', icon: <Lock size={16} /> }]
    : [
        { key: 'profile', label: 'Restaurant Profile', icon: <Store size={16} /> },
        { key: 'menu', label: 'Menu Management', icon: <Store size={16} /> },
        { key: 'receipt', label: 'Receipt Settings', icon: <ReceiptIcon size={16} /> },
        { key: 'password', label: 'Password', icon: <Lock size={16} /> },
      ];

  return (
    <div className="space-y-6">
      {msg && (
        <div className={`p-3 rounded-lg text-sm ${msg.includes('Failed') || msg.includes('not') ? 'bg-red-500/10 text-red-400 border border-red-500/30' : 'bg-green-500/10 text-green-400 border border-green-500/30'}`}>
          {msg}
        </div>
      )}

      <div className="flex gap-2">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key as typeof tab)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm ${tab === t.key ? 'bg-yellow-500 text-black' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {tab === 'profile' && restaurant && (
        <div className="bg-gray-900 rounded-xl border border-yellow-900/30 p-6 space-y-4">
          <h3 className="text-white font-semibold text-lg">Restaurant Profile</h3>

          <div className="flex items-center gap-4">
            {restaurant.logo ? (
              <img src={restaurant.logo} alt="" className="w-20 h-20 rounded-xl object-cover border border-gray-700" />
            ) : (
              <div className="w-20 h-20 bg-gray-800 rounded-xl flex items-center justify-center border border-gray-700">
                <Store size={32} className="text-gray-600" />
              </div>
            )}
            <label className="flex items-center gap-2 bg-yellow-500/20 text-yellow-500 px-4 py-2 rounded-lg cursor-pointer hover:bg-yellow-500/30">
              <Upload size={16} /> Upload Logo
              <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-gray-400 text-sm block mb-1">Restaurant Name</label>
              <input value={restaurant.name} onChange={e => setRestaurant({ ...restaurant, name: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white" />
            </div>
            <div>
              <label className="text-gray-400 text-sm block mb-1">Address</label>
              <input value={restaurant.address || ''} onChange={e => setRestaurant({ ...restaurant, address: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white" />
            </div>
            <div>
              <label className="text-gray-400 text-sm block mb-1">Phone</label>
              <input value={restaurant.phone || ''} onChange={e => setRestaurant({ ...restaurant, phone: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white" />
            </div>
            <div>
              <label className="text-gray-400 text-sm block mb-1">Email</label>
              <input value={restaurant.email || ''} onChange={e => setRestaurant({ ...restaurant, email: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white" />
            </div>
            <div>
              <label className="text-gray-400 text-sm block mb-1">Telegram</label>
              <input value={restaurant.telegram || ''} onChange={e => setRestaurant({ ...restaurant, telegram: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white" />
            </div>
            <div>
              <label className="text-gray-400 text-sm block mb-1">Tax Number</label>
              <input value={restaurant.tax_number || ''} onChange={e => setRestaurant({ ...restaurant, tax_number: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white" />
            </div>
            <div>
              <label className="text-gray-400 text-sm block mb-1">Tax Rate (%)</label>
              <input type="number" value={restaurant.tax_rate} onChange={e => setRestaurant({ ...restaurant, tax_rate: parseFloat(e.target.value) })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white" />
            </div>
            <div>
              <label className="text-gray-400 text-sm block mb-1">Service Charge (%)</label>
              <input type="number" value={restaurant.service_charge} onChange={e => setRestaurant({ ...restaurant, service_charge: parseFloat(e.target.value) })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white" />
            </div>
          </div>

          <button onClick={saveRestaurant} disabled={saving}
            className="flex items-center gap-2 bg-yellow-500 text-black px-6 py-2 rounded-lg font-medium hover:bg-yellow-400 disabled:opacity-50">
            <Save size={16} /> {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      )}

      {tab === 'menu' && (
        <div className="space-y-6">
          {/* Categories */}
          <div className="bg-gray-900 rounded-xl border border-yellow-900/30 p-6">
            <h3 className="text-white font-semibold mb-4">Food Categories</h3>
            <div className="flex gap-3 mb-4">
              <input placeholder="Category Name" value={newCat.name} onChange={e => setNewCat({ ...newCat, name: e.target.value })}
                className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm flex-1" />
              <input placeholder="Icon (emoji)" value={newCat.icon} onChange={e => setNewCat({ ...newCat, icon: e.target.value })}
                className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm w-24" />
              <button onClick={addCategory} className="bg-yellow-500 text-black px-4 py-2 rounded-lg font-medium hover:bg-yellow-400">Add</button>
            </div>
            <div className="flex flex-wrap gap-2">
              {categories.map(c => (
                <span key={c.id} className="bg-gray-800 text-gray-300 px-3 py-1 rounded-lg text-sm">{c.icon} {c.name}</span>
              ))}
            </div>
          </div>

          {/* Menu Items */}
          <div className="bg-gray-900 rounded-xl border border-yellow-900/30 p-6">
            <h3 className="text-white font-semibold mb-4">Menu Items</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              <input placeholder="Item Name" value={newItem.name} onChange={e => setNewItem({ ...newItem, name: e.target.value })}
                className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
              <input type="number" placeholder="Price" value={newItem.price || ''} onChange={e => setNewItem({ ...newItem, price: parseFloat(e.target.value) })}
                className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
              <select value={newItem.category_id} onChange={e => setNewItem({ ...newItem, category_id: parseInt(e.target.value) })}
                className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm">
                <option value={0}>No Category</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <button onClick={addMenuItem} className="bg-yellow-500 text-black px-4 py-2 rounded-lg font-medium hover:bg-yellow-400">Add Item</button>
            </div>
            <div className="bg-gray-800/50 rounded-lg overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-700">
                    <th className="text-left text-gray-400 text-sm px-4 py-2">Name</th>
                    <th className="text-left text-gray-400 text-sm px-4 py-2">Price</th>
                    <th className="text-left text-gray-400 text-sm px-4 py-2">Category</th>
                    <th className="text-right text-gray-400 text-sm px-4 py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {menuItems.map(item => (
                    <tr key={item.id} className="border-b border-gray-700/50">
                      <td className="px-4 py-2 text-white text-sm">{item.name}</td>
                      <td className="px-4 py-2 text-yellow-500 text-sm">${item.price.toFixed(2)}</td>
                      <td className="px-4 py-2 text-gray-400 text-sm">{item.category_name || '-'}</td>
                      <td className="px-4 py-2 text-right">
                        <button onClick={() => deleteMenuItem(item.id)} className="text-red-400 hover:text-red-300 text-sm">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'receipt' && restaurant && (
        <div className="bg-gray-900 rounded-xl border border-yellow-900/30 p-6 space-y-4">
          <h3 className="text-white font-semibold text-lg">Receipt Settings</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-gray-800 rounded-lg p-4">
              <span className="text-white">Show Logo on Receipt</span>
              <button onClick={() => setRestaurant({ ...restaurant, receipt_show_logo: restaurant.receipt_show_logo ? 0 : 1 })}
                className={`w-12 h-6 rounded-full transition-colors ${restaurant.receipt_show_logo ? 'bg-yellow-500' : 'bg-gray-600'}`}>
                <div className={`w-5 h-5 bg-white rounded-full transition-transform ${restaurant.receipt_show_logo ? 'translate-x-6' : 'translate-x-0.5'}`} />
              </button>
            </div>
            <div className="flex items-center justify-between bg-gray-800 rounded-lg p-4">
              <span className="text-white">Show Tax on Receipt</span>
              <button onClick={() => setRestaurant({ ...restaurant, receipt_show_tax: restaurant.receipt_show_tax ? 0 : 1 })}
                className={`w-12 h-6 rounded-full transition-colors ${restaurant.receipt_show_tax ? 'bg-yellow-500' : 'bg-gray-600'}`}>
                <div className={`w-5 h-5 bg-white rounded-full transition-transform ${restaurant.receipt_show_tax ? 'translate-x-6' : 'translate-x-0.5'}`} />
              </button>
            </div>
            <div className="flex items-center justify-between bg-gray-800 rounded-lg p-4">
              <span className="text-white">Auto Print After Payment</span>
              <button onClick={() => setRestaurant({ ...restaurant, receipt_auto_print: restaurant.receipt_auto_print ? 0 : 1 })}
                className={`w-12 h-6 rounded-full transition-colors ${restaurant.receipt_auto_print ? 'bg-yellow-500' : 'bg-gray-600'}`}>
                <div className={`w-5 h-5 bg-white rounded-full transition-transform ${restaurant.receipt_auto_print ? 'translate-x-6' : 'translate-x-0.5'}`} />
              </button>
            </div>
            <div>
              <label className="text-gray-400 text-sm block mb-1">Receipt Width (mm)</label>
              <input type="number" value={restaurant.receipt_width} onChange={e => setRestaurant({ ...restaurant, receipt_width: parseInt(e.target.value) })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white" />
            </div>
            <div>
              <label className="text-gray-400 text-sm block mb-1">Footer Message</label>
              <input value={restaurant.receipt_footer} onChange={e => setRestaurant({ ...restaurant, receipt_footer: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white" />
            </div>
          </div>
          <button onClick={saveRestaurant} disabled={saving}
            className="flex items-center gap-2 bg-yellow-500 text-black px-6 py-2 rounded-lg font-medium hover:bg-yellow-400 disabled:opacity-50">
            <Save size={16} /> Save Receipt Settings
          </button>
        </div>
      )}

      {tab === 'password' && (
        <div className="bg-gray-900 rounded-xl border border-yellow-900/30 p-6 space-y-4 max-w-md">
          <h3 className="text-white font-semibold text-lg">Change Password</h3>
          <input type="password" placeholder="Current Password" value={passwordForm.old_password}
            onChange={e => setPasswordForm({ ...passwordForm, old_password: e.target.value })}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white" />
          <input type="password" placeholder="New Password" value={passwordForm.new_password}
            onChange={e => setPasswordForm({ ...passwordForm, new_password: e.target.value })}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white" />
          <input type="password" placeholder="Confirm New Password" value={passwordForm.confirm}
            onChange={e => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white" />
          <button onClick={changePassword}
            className="flex items-center gap-2 bg-yellow-500 text-black px-6 py-2 rounded-lg font-medium hover:bg-yellow-400">
            <Lock size={16} /> Change Password
          </button>
        </div>
      )}
    </div>
  );
}
