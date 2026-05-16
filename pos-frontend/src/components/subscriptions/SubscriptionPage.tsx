import { useState, useEffect } from 'react';
import api from '../../services/api';
import { Plan, Subscription } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { Check, AlertTriangle } from 'lucide-react';

interface SubscriptionPageProps {
  expiredRestaurantId?: number;
}

export default function SubscriptionPage({ expiredRestaurantId }: SubscriptionPageProps) {
  const { user } = useAuth();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [processing, setProcessing] = useState(false);
  const [checkStatus, setCheckStatus] = useState<{ active: boolean; days_remaining?: number; plan?: string } | null>(null);

  useEffect(() => {
    api.get('/api/subscriptions/plans').then(r => setPlans(r.data)).catch(() => {});
    api.get('/api/subscriptions').then(r => setSubscriptions(r.data)).catch(() => {});
    const rid = expiredRestaurantId || user?.restaurant_id;
    if (rid) {
      api.get(`/api/subscriptions/check/${rid}`).then(r => setCheckStatus(r.data)).catch(() => {});
    }
  }, [user, expiredRestaurantId]);

  const handleSubscribe = async (plan: Plan) => {
    const rid = expiredRestaurantId || user?.restaurant_id;
    if (!rid) return;
    setProcessing(true);
    setSelectedPlan(plan);
    try {
      const subRes = await api.post('/api/subscriptions', {
        restaurant_id: rid,
        plan_months: plan.months,
        payment_method: 'khqr',
      });

      // Generate KHQR
      await api.post(`/api/subscriptions/generate-khqr?restaurant_id=${rid}&plan_months=${plan.months}`);

      // For demo, auto-activate
      await api.post(`/api/subscriptions/${subRes.data.id}/activate`);

      setSelectedPlan(null);
      alert(`Subscription activated! Plan: ${plan.name}, Expiry: ${subRes.data.expiry_date}`);
      
      // Reload
      api.get('/api/subscriptions').then(r => setSubscriptions(r.data)).catch(() => {});
      if (rid) {
        api.get(`/api/subscriptions/check/${rid}`).then(r => setCheckStatus(r.data)).catch(() => {});
      }
      
      if (expiredRestaurantId) {
        window.location.reload();
      }
    } catch {
      alert('Failed to process subscription');
    }
    setProcessing(false);
  };

  const isExpired = expiredRestaurantId !== undefined;

  return (
    <div className={`space-y-6 ${isExpired ? 'min-h-screen bg-gray-950 p-8' : ''}`}>
      {isExpired && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-6 text-center">
          <AlertTriangle size={48} className="mx-auto text-red-400 mb-3" />
          <h2 className="text-xl font-bold text-white mb-2">License Expired</h2>
          <p className="text-gray-400">Your subscription has expired. Please select a plan to continue using the POS system.</p>
        </div>
      )}

      {checkStatus && checkStatus.active && (
        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 flex items-center gap-4">
          <Check size={24} className="text-green-400" />
          <div>
            <p className="text-white font-medium">Active Subscription: {checkStatus.plan}</p>
            <p className="text-gray-400 text-sm">{checkStatus.days_remaining} days remaining</p>
          </div>
        </div>
      )}

      <div>
        <h3 className="text-lg font-semibold text-white mb-4">Subscription Plans</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {plans.map(plan => (
            <div key={plan.months} className={`bg-gray-900 rounded-xl border transition-all hover:border-yellow-500/50 p-6 ${
              plan.months === 12 ? 'border-yellow-500/50 ring-1 ring-yellow-500/20' : 'border-yellow-900/30'
            }`}>
              {plan.months === 12 && (
                <div className="bg-yellow-500 text-black text-xs font-bold px-3 py-1 rounded-full w-fit mb-3">POPULAR</div>
              )}
              <h4 className="text-white font-bold text-lg">{plan.name}</h4>
              <div className="mt-3">
                <span className="text-3xl font-bold text-yellow-500">${plan.price}</span>
                <span className="text-gray-500 text-sm ml-1">/ {plan.name.toLowerCase()}</span>
              </div>
              <ul className="mt-4 space-y-2 text-sm text-gray-400">
                <li className="flex items-center gap-2"><Check size={14} className="text-green-400" /> Full POS Access</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-green-400" /> Kitchen Display</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-green-400" /> Receipt Printing</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-green-400" /> Reports & Analytics</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-green-400" /> Inventory Management</li>
                {plan.months >= 12 && (
                  <li className="flex items-center gap-2"><Check size={14} className="text-yellow-400" /> KHQR Payment</li>
                )}
              </ul>
              <button
                onClick={() => handleSubscribe(plan)}
                disabled={processing}
                className={`w-full mt-4 py-2.5 rounded-lg font-medium transition-all ${
                  plan.months === 12
                    ? 'bg-gradient-to-r from-yellow-500 to-yellow-600 text-black hover:from-yellow-400 hover:to-yellow-500'
                    : 'bg-gray-800 text-white hover:bg-gray-700 border border-gray-700'
                } disabled:opacity-50`}
              >
                {processing && selectedPlan?.months === plan.months ? 'Processing...' : 'Subscribe'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {user?.role === 'super_admin' && subscriptions.length > 0 && (
        <div className="bg-gray-900 rounded-xl border border-yellow-900/30 overflow-hidden">
          <div className="p-4 border-b border-gray-800">
            <h3 className="text-white font-semibold">All Subscriptions</h3>
          </div>
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left text-gray-400 text-sm px-4 py-3">Restaurant</th>
                <th className="text-left text-gray-400 text-sm px-4 py-3">Plan</th>
                <th className="text-left text-gray-400 text-sm px-4 py-3">Price</th>
                <th className="text-left text-gray-400 text-sm px-4 py-3">License Key</th>
                <th className="text-left text-gray-400 text-sm px-4 py-3">Status</th>
                <th className="text-left text-gray-400 text-sm px-4 py-3">Expiry</th>
              </tr>
            </thead>
            <tbody>
              {subscriptions.map(sub => (
                <tr key={sub.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                  <td className="px-4 py-3 text-white text-sm">{sub.restaurant_name || `#${sub.restaurant_id}`}</td>
                  <td className="px-4 py-3 text-gray-400 text-sm">{sub.plan_name}</td>
                  <td className="px-4 py-3 text-yellow-500 text-sm">${sub.price}</td>
                  <td className="px-4 py-3 text-gray-500 text-xs font-mono">{sub.license_key?.slice(0, 16)}...</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      sub.status === 'active' ? 'bg-green-500/20 text-green-400' :
                      sub.status === 'expired' ? 'bg-red-500/20 text-red-400' :
                      'bg-yellow-500/20 text-yellow-400'
                    }`}>{sub.status}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-400 text-sm">{new Date(sub.expiry_date).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
