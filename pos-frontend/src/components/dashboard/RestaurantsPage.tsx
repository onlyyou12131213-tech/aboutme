import { useState, useEffect } from 'react';
import api from '../../services/api';
import { Restaurant } from '../../types';
import { Store, Ban, CheckCircle, Key, RefreshCw } from 'lucide-react';

export default function RestaurantsPage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [showLicense, setShowLicense] = useState<number | null>(null);
  const [licenseMonths, setLicenseMonths] = useState(1);

  const load = () => { api.get('/api/restaurants').then(r => setRestaurants(r.data)).catch(() => {}); };
  useEffect(() => { load(); }, []);

  const suspend = async (id: number) => {
    await api.post(`/api/restaurants/${id}/suspend`);
    load();
  };

  const activate = async (id: number) => {
    await api.post(`/api/restaurants/${id}/activate`);
    load();
  };

  const generateLicense = async (restaurantId: number) => {
    try {
      const res = await api.post(`/api/subscriptions/generate-license?restaurant_id=${restaurantId}&months=${licenseMonths}`);
      alert(`License generated!\nKey: ${res.data.license_key}\nExpiry: ${res.data.expiry_date}`);
      setShowLicense(null);
      load();
    } catch { alert('Failed to generate license'); }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-white">Restaurants</h3>
        <button onClick={load} className="p-2 bg-gray-800 rounded-lg text-gray-400 hover:text-yellow-500"><RefreshCw size={16} /></button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {restaurants.map(r => (
          <div key={r.id} className="bg-gray-900 rounded-xl border border-yellow-900/30 p-5">
            <div className="flex items-center gap-3 mb-3">
              {r.logo ? (
                <img src={r.logo} alt="" className="w-12 h-12 rounded-xl object-cover" />
              ) : (
                <div className="w-12 h-12 bg-gray-800 rounded-xl flex items-center justify-center"><Store size={24} className="text-gray-600" /></div>
              )}
              <div>
                <h4 className="text-white font-semibold">{r.name}</h4>
                <p className="text-gray-500 text-xs">{r.owner_name || 'No owner'}</p>
              </div>
            </div>
            <div className="space-y-1 text-sm text-gray-400 mb-3">
              {r.address && <p>{r.address}</p>}
              {r.phone && <p>{r.phone}</p>}
              <p>Orders: {r.total_orders || 0}</p>
              {r.license_expiry && <p>License: {new Date(r.license_expiry).toLocaleDateString()}</p>}
            </div>
            <div className="flex items-center gap-2 mb-3">
              <span className={`text-xs px-2 py-1 rounded-full ${r.is_active ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                {r.is_active ? 'Active' : 'Inactive'}
              </span>
              {r.is_suspended ? <span className="text-xs bg-red-500/20 text-red-400 px-2 py-1 rounded-full">Suspended</span> : null}
            </div>
            <div className="flex gap-2">
              {r.is_suspended ? (
                <button onClick={() => activate(r.id)} className="flex-1 flex items-center justify-center gap-1 bg-green-500/20 text-green-400 py-2 rounded-lg text-sm hover:bg-green-500/30">
                  <CheckCircle size={14} /> Activate
                </button>
              ) : (
                <button onClick={() => suspend(r.id)} className="flex-1 flex items-center justify-center gap-1 bg-red-500/20 text-red-400 py-2 rounded-lg text-sm hover:bg-red-500/30">
                  <Ban size={14} /> Suspend
                </button>
              )}
              <button onClick={() => setShowLicense(showLicense === r.id ? null : r.id)}
                className="flex-1 flex items-center justify-center gap-1 bg-yellow-500/20 text-yellow-400 py-2 rounded-lg text-sm hover:bg-yellow-500/30">
                <Key size={14} /> License
              </button>
            </div>
            {showLicense === r.id && (
              <div className="mt-3 bg-gray-800 rounded-lg p-3 space-y-2">
                <select value={licenseMonths} onChange={e => setLicenseMonths(parseInt(e.target.value))}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm">
                  <option value={1}>1 Month - $20</option>
                  <option value={2}>2 Months - $30</option>
                  <option value={3}>3 Months - $40</option>
                  <option value={5}>5 Months - $60</option>
                  <option value={6}>6 Months - $70</option>
                  <option value={12}>1 Year - $100</option>
                  <option value={24}>2 Years - $180</option>
                </select>
                <button onClick={() => generateLicense(r.id)}
                  className="w-full bg-yellow-500 text-black py-2 rounded-lg font-medium text-sm hover:bg-yellow-400">
                  Generate License
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
