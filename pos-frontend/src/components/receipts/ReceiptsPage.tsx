import { useState, useEffect } from 'react';
import api from '../../services/api';
import { Receipt } from '../../types';
import { Search, Printer, Eye, RefreshCw } from 'lucide-react';

export default function ReceiptsPage() {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [selected, setSelected] = useState<Receipt | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const load = () => { api.get('/api/receipts').then(r => setReceipts(r.data)).catch(() => {}); };
  useEffect(() => { load(); }, []);

  const filteredReceipts = receipts.filter(r =>
    !searchTerm || r.invoice_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.cashier_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const printReceipt = (receipt: Receipt) => {
    const data = receipt.receipt_data;
    const w = window.open('', '_blank', 'width=400,height=600');
    if (!w) return;
    w.document.write(`
      <html><head><title>Receipt</title>
      <style>body{font-family:monospace;max-width:300px;margin:0 auto;padding:20px;font-size:12px}
      .center{text-align:center}.line{border-top:1px dashed #000;margin:8px 0}
      .row{display:flex;justify-content:space-between}.bold{font-weight:bold}
      .logo{max-width:80px;max-height:80px;margin:0 auto;display:block}</style></head><body>
      ${data.settings.show_logo && data.restaurant.logo ? `<img src="${data.restaurant.logo}" class="logo"/>` : ''}
      <div class="center bold" style="font-size:16px">${data.restaurant.name}</div>
      ${data.restaurant.address ? `<div class="center">${data.restaurant.address}</div>` : ''}
      ${data.restaurant.phone ? `<div class="center">${data.restaurant.phone}</div>` : ''}
      <div class="line"></div>
      <div class="row"><span>Invoice:</span><span>${data.order.invoice_number}</span></div>
      ${data.order.table_number ? `<div class="row"><span>Table:</span><span>${data.order.table_number}</span></div>` : ''}
      <div class="row"><span>Cashier:</span><span>${data.cashier}</span></div>
      <div class="row"><span>Date:</span><span>${new Date(data.order.date).toLocaleString()}</span></div>
      <div class="row"><span>Type:</span><span>${data.order.order_type}</span></div>
      <div class="line"></div>
      ${data.items.map(i => `<div class="row"><span>${i.quantity}x ${i.name}</span><span>$${i.total.toFixed(2)}</span></div>`).join('')}
      <div class="line"></div>
      <div class="row"><span>Subtotal:</span><span>$${data.payment.subtotal.toFixed(2)}</span></div>
      ${data.payment.discount > 0 ? `<div class="row"><span>Discount:</span><span>-$${data.payment.discount.toFixed(2)}</span></div>` : ''}
      ${data.settings.show_tax && data.payment.tax > 0 ? `<div class="row"><span>Tax:</span><span>$${data.payment.tax.toFixed(2)}</span></div>` : ''}
      ${data.payment.service_charge > 0 ? `<div class="row"><span>Service:</span><span>$${data.payment.service_charge.toFixed(2)}</span></div>` : ''}
      <div class="line"></div>
      <div class="row bold" style="font-size:14px"><span>TOTAL:</span><span>$${data.payment.grand_total.toFixed(2)}</span></div>
      <div class="line"></div>
      <div class="row"><span>Payment:</span><span>${data.payment.payment_method}</span></div>
      <div class="row"><span>Paid:</span><span>$${data.payment.paid_amount.toFixed(2)}</span></div>
      ${data.payment.change > 0 ? `<div class="row"><span>Change:</span><span>$${data.payment.change.toFixed(2)}</span></div>` : ''}
      <div class="line"></div>
      <div class="center">${data.settings.footer}</div>
      ${data.restaurant.telegram ? `<div class="center" style="margin-top:4px">Telegram: ${data.restaurant.telegram}</div>` : ''}
      </body></html>
    `);
    w.document.close();
    w.print();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-white">Receipt History</h3>
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-gray-800 rounded-lg px-3 py-2 border border-gray-700">
            <Search size={16} className="text-gray-500" />
            <input type="text" placeholder="Search receipts..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
              className="bg-transparent border-none outline-none text-white text-sm ml-2 w-48" />
          </div>
          <button onClick={load} className="p-2 bg-gray-800 rounded-lg text-gray-400 hover:text-yellow-500">
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      <div className="bg-gray-900 rounded-xl border border-yellow-900/30 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-800">
              <th className="text-left text-gray-400 text-sm px-4 py-3">Invoice ID</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Cashier</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Total</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Payment</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Date</th>
              <th className="text-left text-gray-400 text-sm px-4 py-3">Status</th>
              <th className="text-right text-gray-400 text-sm px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredReceipts.map(r => (
              <tr key={r.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                <td className="px-4 py-3 text-yellow-500 text-sm font-mono">{r.invoice_number}</td>
                <td className="px-4 py-3 text-white text-sm">{r.cashier_name}</td>
                <td className="px-4 py-3 text-white text-sm font-medium">${r.receipt_data.payment.grand_total.toFixed(2)}</td>
                <td className="px-4 py-3 text-gray-400 text-sm">{r.receipt_data.payment.payment_method}</td>
                <td className="px-4 py-3 text-gray-400 text-sm">{new Date(r.created_at).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  {r.is_refunded ? (
                    <span className="text-xs bg-red-500/20 text-red-400 px-2 py-1 rounded-full">Refunded</span>
                  ) : (
                    <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded-full">Paid</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right flex justify-end gap-2">
                  <button onClick={() => setSelected(r)} className="text-blue-400 hover:text-blue-300"><Eye size={14} /></button>
                  <button onClick={() => printReceipt(r)} className="text-yellow-400 hover:text-yellow-300"><Printer size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Receipt Preview Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={() => setSelected(null)}>
          <div className="bg-white rounded-xl max-w-sm w-full p-6 text-black max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            {selected.receipt_data.settings.show_logo && selected.receipt_data.restaurant.logo && (
              <img src={selected.receipt_data.restaurant.logo} alt="" className="w-20 h-20 mx-auto mb-2 object-contain" />
            )}
            <h3 className="text-center font-bold text-lg">{selected.receipt_data.restaurant.name}</h3>
            {selected.receipt_data.restaurant.address && <p className="text-center text-gray-600 text-sm">{selected.receipt_data.restaurant.address}</p>}
            {selected.receipt_data.restaurant.phone && <p className="text-center text-gray-600 text-sm">{selected.receipt_data.restaurant.phone}</p>}
            <hr className="my-3 border-dashed" />
            <div className="text-sm space-y-1">
              <div className="flex justify-between"><span>Invoice:</span><span>{selected.receipt_data.order.invoice_number}</span></div>
              {selected.receipt_data.order.table_number && <div className="flex justify-between"><span>Table:</span><span>{selected.receipt_data.order.table_number}</span></div>}
              <div className="flex justify-between"><span>Cashier:</span><span>{selected.receipt_data.cashier}</span></div>
              <div className="flex justify-between"><span>Date:</span><span>{new Date(selected.receipt_data.order.date).toLocaleString()}</span></div>
            </div>
            <hr className="my-3 border-dashed" />
            {selected.receipt_data.items.map((item, i) => (
              <div key={i} className="flex justify-between text-sm py-1">
                <span>{item.quantity}x {item.name}</span>
                <span>${item.total.toFixed(2)}</span>
              </div>
            ))}
            <hr className="my-3 border-dashed" />
            <div className="text-sm space-y-1">
              <div className="flex justify-between"><span>Subtotal:</span><span>${selected.receipt_data.payment.subtotal.toFixed(2)}</span></div>
              {selected.receipt_data.payment.discount > 0 && <div className="flex justify-between text-red-500"><span>Discount:</span><span>-${selected.receipt_data.payment.discount.toFixed(2)}</span></div>}
              {selected.receipt_data.payment.tax > 0 && <div className="flex justify-between"><span>Tax:</span><span>${selected.receipt_data.payment.tax.toFixed(2)}</span></div>}
            </div>
            <hr className="my-3 border-dashed" />
            <div className="flex justify-between font-bold text-lg">
              <span>TOTAL</span>
              <span>${selected.receipt_data.payment.grand_total.toFixed(2)}</span>
            </div>
            <hr className="my-3 border-dashed" />
            <p className="text-center text-gray-600 text-sm">{selected.receipt_data.settings.footer}</p>
            <div className="flex gap-2 mt-4">
              <button onClick={() => printReceipt(selected)} className="flex-1 bg-yellow-500 text-black py-2 rounded-lg font-medium flex items-center justify-center gap-2">
                <Printer size={16} /> Print
              </button>
              <button onClick={() => setSelected(null)} className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg font-medium">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
