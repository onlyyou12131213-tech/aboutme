import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { ShoppingCart, ArrowLeft } from 'lucide-react';

interface RegisterPageProps {
  onBack: () => void;
}

export default function RegisterPage({ onBack }: RegisterPageProps) {
  const { register } = useAuth();
  const [form, setForm] = useState({
    username: '', email: '', password: '', full_name: '', restaurant_name: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const success = await register(form);
    setLoading(false);
    if (!success) setError('Registration failed. Username or email may already exist.');
  };

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-gradient-to-br from-yellow-900/20 via-transparent to-yellow-900/10" />
      <div className="relative w-full max-w-md">
        <div className="bg-gray-900 rounded-2xl border border-yellow-900/30 p-8 shadow-2xl shadow-yellow-900/10">
          <button onClick={onBack} className="flex items-center gap-2 text-gray-400 hover:text-yellow-500 mb-4 text-sm">
            <ArrowLeft size={16} /> Back to login
          </button>

          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-gradient-to-br from-yellow-500 to-yellow-700 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <ShoppingCart size={32} className="text-black" />
            </div>
            <h1 className="text-2xl font-bold text-white">Register Restaurant</h1>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 mb-4">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="text" placeholder="Full Name" required
              value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:border-yellow-500 outline-none"
            />
            <input
              type="text" placeholder="Username" required
              value={form.username} onChange={e => setForm({ ...form, username: e.target.value })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:border-yellow-500 outline-none"
            />
            <input
              type="email" placeholder="Email" required
              value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:border-yellow-500 outline-none"
            />
            <input
              type="password" placeholder="Password" required
              value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:border-yellow-500 outline-none"
            />
            <input
              type="text" placeholder="Restaurant Name" required
              value={form.restaurant_name} onChange={e => setForm({ ...form, restaurant_name: e.target.value })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:border-yellow-500 outline-none"
            />
            <button
              type="submit" disabled={loading}
              className="w-full bg-gradient-to-r from-yellow-500 to-yellow-600 text-black font-semibold py-3 rounded-lg hover:from-yellow-400 hover:to-yellow-500 transition-all disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Register'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
