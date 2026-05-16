import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Bell, Menu, Search, User } from 'lucide-react';
import api from '../../services/api';

interface HeaderProps {
  title: string;
  onToggleSidebar?: () => void;
}

export default function Header({ title, onToggleSidebar }: HeaderProps) {
  const { user } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (user?.restaurant_id || user?.role === 'super_admin') {
      api.get('/api/notifications/unread-count').then(r => setUnread(r.data.count)).catch(() => {});
    }
  }, [user]);

  return (
    <header className="bg-gray-950 border-b border-yellow-900/30 px-6 py-4 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <button onClick={onToggleSidebar} className="text-gray-400 hover:text-yellow-500 lg:hidden">
          <Menu size={24} />
        </button>
        <h2 className="text-xl font-bold text-white">{title}</h2>
      </div>

      <div className="flex items-center gap-4">
        <div className="hidden md:flex items-center bg-gray-900 rounded-lg px-3 py-2">
          <Search size={16} className="text-gray-500" />
          <input type="text" placeholder="Search..." className="bg-transparent border-none outline-none text-gray-300 text-sm ml-2 w-40" />
        </div>

        <button className="relative text-gray-400 hover:text-yellow-500 transition-colors">
          <Bell size={20} />
          {unread > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-white text-xs flex items-center justify-center">
              {unread}
            </span>
          )}
        </button>

        <div className="flex items-center gap-2">
          {user?.profile_image ? (
            <img src={user.profile_image} alt="" className="w-8 h-8 rounded-full object-cover" />
          ) : (
            <div className="w-8 h-8 bg-yellow-600 rounded-full flex items-center justify-center">
              <User size={16} className="text-black" />
            </div>
          )}
          <span className="text-gray-300 text-sm hidden md:block">{user?.full_name}</span>
        </div>
      </div>
    </header>
  );
}
