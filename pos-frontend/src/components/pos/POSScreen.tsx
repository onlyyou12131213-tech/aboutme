import { useState, useEffect } from 'react';
import api from '../../services/api';
import { Category, MenuItem, CartItem, TableInfo } from '../../types';
import { Search, Plus, Minus, Trash2, ShoppingCart, CreditCard, DollarSign, QrCode, Percent } from 'lucide-react';

interface POSScreenProps {
  onOrderComplete?: () => void;
}

export default function POSScreen({ onOrderComplete }: POSScreenProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState('');
  const [orderType, setOrderType] = useState('dine_in');
  const [selectedTable, setSelectedTable] = useState<number | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerNote, setCustomerNote] = useState('');
  const [discount, setDiscount] = useState(0);
  const [discountType, setDiscountType] = useState('fixed');
  const [showPayment, setShowPayment] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paidAmount, setPaidAmount] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    api.get('/api/menu/categories').then(r => setCategories(r.data)).catch(() => {});
    api.get('/api/menu/items').then(r => setItems(r.data)).catch(() => {});
    api.get('/api/tables').then(r => setTables(r.data)).catch(() => {});
  }, []);

  const filteredItems = items.filter(i => {
    if (search && !i.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (selectedCategory && i.category_id !== selectedCategory) return false;
    return i.is_available;
  });

  const addToCart = (item: MenuItem) => {
    const existing = cart.find(c => c.menu_item_id === item.id);
    if (existing) {
      setCart(cart.map(c => c.menu_item_id === item.id ? { ...c, quantity: c.quantity + 1 } : c));
    } else {
      setCart([...cart, { menu_item_id: item.id, name: item.name, price: item.price, quantity: 1, image: item.image, addons: '[]' }]);
    }
  };

  const updateQuantity = (itemId: number, delta: number) => {
    setCart(cart.map(c => {
      if (c.menu_item_id === itemId) {
        const newQty = c.quantity + delta;
        return newQty > 0 ? { ...c, quantity: newQty } : c;
      }
      return c;
    }).filter(c => c.quantity > 0));
  };

  const removeFromCart = (itemId: number) => {
    setCart(cart.filter(c => c.menu_item_id !== itemId));
  };

  const subtotal = cart.reduce((sum, c) => sum + c.price * c.quantity, 0);
  const discountAmount = discountType === 'percentage' ? subtotal * (discount / 100) : discount;
  const taxRate = 0;
  const tax = (subtotal - discountAmount) * (taxRate / 100);
  const grandTotal = subtotal - discountAmount + tax;
  const change = parseFloat(paidAmount || '0') - grandTotal;

  const handleOrder = async () => {
    if (cart.length === 0) return;
    setProcessing(true);
    try {
      const orderRes = await api.post('/api/orders', {
        table_id: selectedTable,
        order_type: orderType,
        items: cart.map(c => ({ menu_item_id: c.menu_item_id, quantity: c.quantity, notes: c.notes, addons: c.addons })),
        customer_name: customerName,
        customer_note: customerNote,
        discount, discount_type: discountType,
      });

      const orderId = orderRes.data.id;
      const total = orderRes.data.grand_total;

      await api.post('/api/payments', {
        order_id: orderId,
        amount: total,
        payment_method: paymentMethod,
        paid_amount: parseFloat(paidAmount || '0') || total,
      });

      await api.post(`/api/receipts/generate/${orderId}`);

      setCart([]);
      setShowPayment(false);
      setCustomerName('');
      setCustomerNote('');
      setDiscount(0);
      setSelectedTable(null);
      setPaidAmount('');
      onOrderComplete?.();
      alert('Order completed! Receipt generated.');
    } catch (err) {
      alert('Failed to process order');
    }
    setProcessing(false);
  };

  return (
    <div className="flex h-[calc(100vh-73px)] bg-gray-950">
      {/* LEFT - Categories + Menu */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Order Type Tabs */}
        <div className="flex gap-2 p-4 pb-2">
          {['dine_in', 'takeaway', 'delivery'].map(t => (
            <button
              key={t}
              onClick={() => setOrderType(t)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                orderType === t ? 'bg-yellow-500 text-black' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
              }`}
            >
              {t.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="px-4 py-2">
          <div className="flex items-center bg-gray-800 rounded-lg px-3 py-2 border border-gray-700">
            <Search size={16} className="text-gray-500" />
            <input
              type="text" placeholder="Search menu..."
              value={search} onChange={e => setSearch(e.target.value)}
              className="bg-transparent border-none outline-none text-white text-sm ml-2 flex-1"
            />
          </div>
        </div>

        {/* Categories */}
        <div className="flex gap-2 px-4 py-2 overflow-x-auto">
          <button
            onClick={() => setSelectedCategory(null)}
            className={`px-4 py-2 rounded-lg text-sm whitespace-nowrap transition-all ${
              !selectedCategory ? 'bg-yellow-500/20 text-yellow-500 border border-yellow-500/30' : 'bg-gray-800 text-gray-400'
            }`}
          >
            All
          </button>
          {categories.map(c => (
            <button
              key={c.id}
              onClick={() => setSelectedCategory(c.id)}
              className={`px-4 py-2 rounded-lg text-sm whitespace-nowrap transition-all ${
                selectedCategory === c.id ? 'bg-yellow-500/20 text-yellow-500 border border-yellow-500/30' : 'bg-gray-800 text-gray-400'
              }`}
            >
              {c.icon} {c.name}
            </button>
          ))}
        </div>

        {/* Menu Grid */}
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 content-start">
          {filteredItems.map(item => (
            <button
              key={item.id}
              onClick={() => addToCart(item)}
              className="bg-gray-800 rounded-xl border border-gray-700 hover:border-yellow-500/50 transition-all text-left overflow-hidden group"
            >
              {item.image ? (
                <img src={item.image} alt={item.name} className="w-full h-24 object-cover" />
              ) : (
                <div className="w-full h-24 bg-gray-700 flex items-center justify-center">
                  <ShoppingCart size={24} className="text-gray-500" />
                </div>
              )}
              <div className="p-3">
                <p className="text-white text-sm font-medium truncate">{item.name}</p>
                <p className="text-yellow-500 font-bold mt-1">${item.price.toFixed(2)}</p>
              </div>
              <div className="absolute inset-0 bg-yellow-500/0 group-hover:bg-yellow-500/5 transition-all rounded-xl" />
            </button>
          ))}
          {filteredItems.length === 0 && (
            <div className="col-span-full text-center text-gray-500 py-12">
              No menu items found. Add items in Menu Management.
            </div>
          )}
        </div>
      </div>

      {/* RIGHT - Cart */}
      <div className="w-80 lg:w-96 bg-gray-900 border-l border-yellow-900/30 flex flex-col">
        <div className="p-4 border-b border-gray-800">
          <h3 className="text-white font-semibold flex items-center gap-2">
            <ShoppingCart size={18} className="text-yellow-500" />
            Current Order ({cart.reduce((s, c) => s + c.quantity, 0)} items)
          </h3>
        </div>

        {/* Table Selection */}
        {orderType === 'dine_in' && (
          <div className="px-4 py-2 border-b border-gray-800">
            <select
              value={selectedTable || ''}
              onChange={e => setSelectedTable(e.target.value ? parseInt(e.target.value) : null)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm"
            >
              <option value="">Select Table</option>
              {tables.filter(t => t.status === 'available').map(t => (
                <option key={t.id} value={t.id}>Table {t.table_number} ({t.capacity} seats)</option>
              ))}
            </select>
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cart.map(item => (
            <div key={item.menu_item_id} className="bg-gray-800 rounded-lg p-3 border border-gray-700">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <p className="text-white text-sm font-medium">{item.name}</p>
                  <p className="text-yellow-500 text-sm">${(item.price * item.quantity).toFixed(2)}</p>
                </div>
                <button onClick={() => removeFromCart(item.menu_item_id)} className="text-red-400 hover:text-red-300">
                  <Trash2 size={14} />
                </button>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <button onClick={() => updateQuantity(item.menu_item_id, -1)} className="w-7 h-7 bg-gray-700 rounded-md flex items-center justify-center text-gray-300 hover:bg-gray-600">
                  <Minus size={14} />
                </button>
                <span className="text-white font-medium text-sm w-8 text-center">{item.quantity}</span>
                <button onClick={() => updateQuantity(item.menu_item_id, 1)} className="w-7 h-7 bg-yellow-500/20 rounded-md flex items-center justify-center text-yellow-500 hover:bg-yellow-500/30">
                  <Plus size={14} />
                </button>
                <span className="text-gray-500 text-xs ml-auto">@ ${item.price.toFixed(2)}</span>
              </div>
            </div>
          ))}
          {cart.length === 0 && (
            <div className="text-center text-gray-500 py-8">
              <ShoppingCart size={32} className="mx-auto mb-2 opacity-50" />
              <p className="text-sm">Cart is empty</p>
            </div>
          )}
        </div>

        {/* Customer Info */}
        <div className="px-4 py-2 border-t border-gray-800 space-y-2">
          <input
            type="text" placeholder="Customer Name (optional)"
            value={customerName} onChange={e => setCustomerName(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm"
          />
          <div className="flex gap-2">
            <input
              type="number" placeholder="Discount"
              value={discount || ''} onChange={e => setDiscount(parseFloat(e.target.value) || 0)}
              className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm"
            />
            <button
              onClick={() => setDiscountType(discountType === 'fixed' ? 'percentage' : 'fixed')}
              className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-gray-400 hover:text-yellow-500"
            >
              {discountType === 'fixed' ? <DollarSign size={16} /> : <Percent size={16} />}
            </button>
          </div>
        </div>

        {/* Totals */}
        <div className="px-4 py-3 border-t border-gray-800 space-y-1">
          <div className="flex justify-between text-gray-400 text-sm">
            <span>Subtotal</span><span>${subtotal.toFixed(2)}</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between text-red-400 text-sm">
              <span>Discount</span><span>-${discountAmount.toFixed(2)}</span>
            </div>
          )}
          {tax > 0 && (
            <div className="flex justify-between text-gray-400 text-sm">
              <span>Tax</span><span>${tax.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-white font-bold text-lg pt-2 border-t border-gray-700">
            <span>Total</span><span className="text-yellow-500">${grandTotal.toFixed(2)}</span>
          </div>
        </div>

        {/* Payment */}
        {!showPayment ? (
          <div className="p-4 pt-0">
            <button
              onClick={() => setShowPayment(true)}
              disabled={cart.length === 0}
              className="w-full bg-gradient-to-r from-yellow-500 to-yellow-600 text-black font-semibold py-3 rounded-lg hover:from-yellow-400 hover:to-yellow-500 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Proceed to Payment
            </button>
          </div>
        ) : (
          <div className="p-4 pt-0 space-y-3">
            <div className="flex gap-2">
              {[
                { key: 'cash', label: 'Cash', icon: <DollarSign size={14} /> },
                { key: 'khqr', label: 'KHQR', icon: <QrCode size={14} /> },
                { key: 'card', label: 'Card', icon: <CreditCard size={14} /> },
              ].map(m => (
                <button
                  key={m.key}
                  onClick={() => setPaymentMethod(m.key)}
                  className={`flex-1 flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-medium transition-all ${
                    paymentMethod === m.key ? 'bg-yellow-500 text-black' : 'bg-gray-800 text-gray-400'
                  }`}
                >
                  {m.icon}{m.label}
                </button>
              ))}
            </div>
            {paymentMethod === 'cash' && (
              <div>
                <input
                  type="number" placeholder="Paid amount"
                  value={paidAmount} onChange={e => setPaidAmount(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm"
                />
                {change > 0 && <p className="text-green-400 text-sm mt-1">Change: ${change.toFixed(2)}</p>}
              </div>
            )}
            <div className="flex gap-2">
              <button onClick={() => setShowPayment(false)} className="flex-1 py-3 bg-gray-800 text-gray-400 rounded-lg hover:bg-gray-700">
                Cancel
              </button>
              <button
                onClick={handleOrder} disabled={processing}
                className="flex-1 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white font-semibold rounded-lg hover:from-green-400 hover:to-green-500 disabled:opacity-50"
              >
                {processing ? 'Processing...' : 'Complete'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
