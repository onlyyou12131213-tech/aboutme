import { useState, useEffect } from 'react';
import api from '../../services/api';
import { Inventory, Supplier } from '../../types';
import { Plus, AlertTriangle, Trash2 } from 'lucide-react';

export default function InventoryPage() {
  const [items, setItems] = useState<Inventory[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [stats, setStats] = useState({ total: 0, low_stock: 0, expiring: 0, suppliers: 0 });
  const [showAdd, setShowAdd] = useState(false);
  const [tab, setTab] = useState<'inventory' | 'suppliers'>('inventory');
  const [form, setForm] = useState({ name: '', unit: 'kg', quantity: 0, min_quantity: 0, cost_per_unit: 0, supplier_id: 0, expiry_date: '' });
  const [supplierForm, setSupplierForm] = useState({ name: '', contact_person: '', phone: '', email: '', address: '' });

  const load = () => {
    api.get('/api/inventory').then(r => setItems(r.data)).catch(() => {});
    api.get('/api/inventory/suppliers').then(r => setSuppliers(r.data)).catch(() => {});
    api.get('/api/inventory/stats').then(r => setStats(r.data)).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const addItem = async () => {
    await api.post('/api/inventory', { ...form, supplier_id: form.supplier_id || undefined, expiry_date: form.expiry_date || undefined });
    setForm({ name: '', unit: 'kg', quantity: 0, min_quantity: 0, cost_per_unit: 0, supplier_id: 0, expiry_date: '' });
    setShowAdd(false); load();
  };

  const deleteItem = async (id: number) => { if (confirm('Delete?')) { await api.delete(`/api/inventory/${id}`); load(); } };

  const addSupplier = async () => {
    await api.post('/api/inventory/suppliers', supplierForm);
    setSupplierForm({ name: '', contact_person: '', phone: '', email: '', address: '' });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
          <p className="text-gray-400 text-sm">Total Ingredients</p>
          <p className="text-2xl font-bold text-white">{stats.total}</p>
        </div>
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
          <p className="text-gray-400 text-sm">Low Stock</p>
          <p className="text-2xl font-bold text-red-400">{stats.low_stock}</p>
        </div>
        <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-4">
          <p className="text-gray-400 text-sm">Expiring Soon</p>
          <p className="text-2xl font-bold text-orange-400">{stats.expiring}</p>
        </div>
        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4">
          <p className="text-gray-400 text-sm">Suppliers</p>
          <p className="text-2xl font-bold text-white">{stats.suppliers}</p>
        </div>
      </div>

      <div className="flex gap-2 border-b border-gray-800 pb-2">
        <button onClick={() => setTab('inventory')} className={`px-4 py-2 rounded-lg text-sm ${tab === 'inventory' ? 'bg-yellow-500 text-black' : 'text-gray-400'}`}>Inventory</button>
        <button onClick={() => setTab('suppliers')} className={`px-4 py-2 rounded-lg text-sm ${tab === 'suppliers' ? 'bg-yellow-500 text-black' : 'text-gray-400'}`}>Suppliers</button>
      </div>

      {tab === 'inventory' && (
        <>
          <div className="flex justify-between">
            <h3 className="text-white font-semibold">Ingredients</h3>
            <button onClick={() => setShowAdd(!showAdd)} className="flex items-center gap-2 bg-yellow-500 text-black px-4 py-2 rounded-lg font-medium hover:bg-yellow-400">
              <Plus size={16} /> Add Ingredient
            </button>
          </div>

          {showAdd && (
            <div className="bg-gray-900 border border-yellow-900/30 rounded-xl p-4 space-y-3">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <input placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
                <select value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm">
                  <option value="kg">Kg</option><option value="g">Grams</option><option value="L">Liters</option><option value="pcs">Pieces</option><option value="box">Box</option>
                </select>
                <input type="number" placeholder="Quantity" value={form.quantity || ''} onChange={e => setForm({ ...form, quantity: parseFloat(e.target.value) })} className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
                <input type="number" placeholder="Min Quantity" value={form.min_quantity || ''} onChange={e => setForm({ ...form, min_quantity: parseFloat(e.target.value) })} className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
                <input type="number" placeholder="Cost/Unit" value={form.cost_per_unit || ''} onChange={e => setForm({ ...form, cost_per_unit: parseFloat(e.target.value) })} className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
                <input type="date" placeholder="Expiry Date" value={form.expiry_date} onChange={e => setForm({ ...form, expiry_date: e.target.value })} className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
              </div>
              <button onClick={addItem} className="bg-yellow-500 text-black px-4 py-2 rounded-lg font-medium hover:bg-yellow-400">Save</button>
            </div>
          )}

          <div className="bg-gray-900 rounded-xl border border-yellow-900/30 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="text-left text-gray-400 text-sm px-4 py-3">Name</th>
                  <th className="text-left text-gray-400 text-sm px-4 py-3">Qty</th>
                  <th className="text-left text-gray-400 text-sm px-4 py-3">Unit</th>
                  <th className="text-left text-gray-400 text-sm px-4 py-3">Min</th>
                  <th className="text-left text-gray-400 text-sm px-4 py-3">Cost</th>
                  <th className="text-left text-gray-400 text-sm px-4 py-3">Supplier</th>
                  <th className="text-left text-gray-400 text-sm px-4 py-3">Status</th>
                  <th className="text-right text-gray-400 text-sm px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                    <td className="px-4 py-3 text-white text-sm">{item.name}</td>
                    <td className="px-4 py-3 text-white text-sm">{item.quantity}</td>
                    <td className="px-4 py-3 text-gray-400 text-sm">{item.unit}</td>
                    <td className="px-4 py-3 text-gray-400 text-sm">{item.min_quantity}</td>
                    <td className="px-4 py-3 text-gray-400 text-sm">${item.cost_per_unit}</td>
                    <td className="px-4 py-3 text-gray-400 text-sm">{item.supplier_name || '-'}</td>
                    <td className="px-4 py-3">
                      {item.quantity <= item.min_quantity && item.min_quantity > 0 ? (
                        <span className="text-xs bg-red-500/20 text-red-400 px-2 py-1 rounded-full flex items-center gap-1 w-fit">
                          <AlertTriangle size={10} /> Low
                        </span>
                      ) : (
                        <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded-full">OK</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => deleteItem(item.id)} className="text-red-400 hover:text-red-300"><Trash2 size={14} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'suppliers' && (
        <>
          <div className="bg-gray-900 border border-yellow-900/30 rounded-xl p-4 space-y-3">
            <h4 className="text-white font-medium">Add Supplier</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <input placeholder="Name" value={supplierForm.name} onChange={e => setSupplierForm({ ...supplierForm, name: e.target.value })} className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
              <input placeholder="Contact Person" value={supplierForm.contact_person} onChange={e => setSupplierForm({ ...supplierForm, contact_person: e.target.value })} className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
              <input placeholder="Phone" value={supplierForm.phone} onChange={e => setSupplierForm({ ...supplierForm, phone: e.target.value })} className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
              <input placeholder="Email" value={supplierForm.email} onChange={e => setSupplierForm({ ...supplierForm, email: e.target.value })} className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
              <input placeholder="Address" value={supplierForm.address} onChange={e => setSupplierForm({ ...supplierForm, address: e.target.value })} className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
            </div>
            <button onClick={addSupplier} className="bg-yellow-500 text-black px-4 py-2 rounded-lg font-medium hover:bg-yellow-400">Add Supplier</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {suppliers.map(s => (
              <div key={s.id} className="bg-gray-900 border border-gray-800 rounded-xl p-4">
                <h4 className="text-white font-medium">{s.name}</h4>
                {s.contact_person && <p className="text-gray-400 text-sm mt-1">{s.contact_person}</p>}
                {s.phone && <p className="text-gray-500 text-sm">{s.phone}</p>}
                {s.email && <p className="text-gray-500 text-sm">{s.email}</p>}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
