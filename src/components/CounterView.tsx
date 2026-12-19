import { useMemo, useState } from 'react';
import { CheckCircle2, Download, LogOut, Plus, Settings, Trash2 } from 'lucide-react';
import type { MenuCategory, MenuItem, Order } from '../types';
import { formatCurrency, formatTime } from '../utils/format';

interface CounterViewProps {
  menu: MenuItem[];
  orders: Order[];
  onLogout: () => void;
  onCreateMenuItem: (payload: {
    name: string;
    category: MenuCategory;
    price: number;
    initialStock: number;
    description: string;
  }) => Promise<void>;
  onUpdateMenuItem: (
    itemId: string,
    payload: {
      name?: string;
      category?: MenuCategory;
      price?: number;
      initialStock?: number;
    }
  ) => Promise<void>;
  onDeleteMenuItem: (itemId: string) => Promise<void>;
  onMarkPickedUp: (orderId: string) => Promise<void>;
}

const CATEGORY_COLORS: Record<MenuCategory, string> = {
  Mains: '#1E964F',
  'Breads & Snacks': '#CEB268',
  Drinks: '#146B38',
};

export function CounterView({
  menu,
  orders,
  onLogout,
  onCreateMenuItem,
  onUpdateMenuItem,
  onDeleteMenuItem,
  onMarkPickedUp,
}: CounterViewProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [adminEditorOpen, setAdminEditorOpen] = useState(false);

  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<MenuCategory>('Mains');
  const [newPrice, setNewPrice] = useState('50');
  const [newStock, setNewStock] = useState('50');
  const [newDesc, setNewDesc] = useState('');
  const [adminError, setAdminError] = useState<string | null>(null);

  const summary = useMemo(() => {
    let totalSales = 0;
    let portionsSold = 0;

    for (const order of orders) {
      totalSales += order.totalAmount;
      for (const item of order.items) {
        portionsSold += item.quantity;
      }
    }

    return { totalSales, portionsSold, confirmedCount: orders.length };
  }, [orders]);

  const dishSales = useMemo(() => {
    const counts = new Map<string, { qty: number; revenue: number }>();
    for (const dish of menu) {
      counts.set(dish.id, { qty: 0, revenue: 0 });
    }
    for (const order of orders) {
      for (const item of order.items) {
        const entry = counts.get(item.itemId) || { qty: 0, revenue: 0 };
        entry.qty += item.quantity;
        entry.revenue += item.quantity * item.unitPrice;
        counts.set(item.itemId, entry);
      }
    }
    return menu
      .map((dish) => {
        const stat = counts.get(dish.id) || { qty: 0, revenue: 0 };
        return {
          id: dish.id,
          name: dish.name,
          qty: stat.qty,
          revenue: stat.revenue,
        };
      })
      .filter((d) => d.qty > 0)
      .sort((a, b) => b.qty - a.qty);
  }, [menu, orders]);

  const maxDishQty = useMemo(
    () => Math.max(1, ...dishSales.map((d) => d.qty)),
    [dishSales]
  );

  const categoryBreakdown = useMemo(() => {
    const totals = new Map<MenuCategory, { qty: number; revenue: number }>();
    for (const order of orders) {
      for (const line of order.items) {
        const dish = menu.find((m) => m.id === line.itemId);
        const cat: MenuCategory = dish ? dish.category : 'Mains';
        const cur = totals.get(cat) || { qty: 0, revenue: 0 };
        cur.qty += line.quantity;
        cur.revenue += line.quantity * line.unitPrice;
        totals.set(cat, cur);
      }
    }

    const totalRevenue = Array.from(totals.values()).reduce((s, v) => s + v.revenue, 0);
    const items = (Object.keys(CATEGORY_COLORS) as MenuCategory[])
      .map((category) => {
        const stat = totals.get(category) || { qty: 0, revenue: 0 };
        const pct = totalRevenue > 0 ? Math.round((stat.revenue / totalRevenue) * 100) : 0;
        return {
          category,
          color: CATEGORY_COLORS[category],
          qty: stat.qty,
          revenue: stat.revenue,
          pct,
        };
      })
      .filter((c) => c.qty > 0);

    return { items, totalRevenue };
  }, [menu, orders]);

  const visibleOrders = orders;

  const handlePickup = async (orderId: string) => {
    setBusyId(orderId);
    try {
      await onMarkPickedUp(orderId);
    } finally {
      setBusyId(null);
    }
  };

  const handleAddDish = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    try {
      await onCreateMenuItem({
        name: newName,
        category: newCategory,
        price: Number(newPrice),
        initialStock: Number(newStock),
        description: newDesc,
      });
      setNewName('');
      setNewPrice('50');
      setNewStock('50');
      setNewDesc('');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Could not add dish');
    }
  };

  const handleExportCsv = () => {
    const header = ['Ticket', 'Time', 'Customer', 'Items', 'Method', 'Payment', 'Total KES'];
    const rows = visibleOrders.map((o) => [
      `#${o.ticketNumber}`,
      formatTime(o.createdAt),
      `"${o.customerName.replace(/"/g, '""')}"`,
      `"${o.items.map((i) => `${i.quantity}x ${i.name}`).join('; ').replace(/"/g, '""')}"`,
      o.paymentMethod,
      o.paymentStatus,
      String(o.totalAmount),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mess-sales-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let offsetAccum = 0;

  return (
    <div>
      {/* Calm Dark Forest Hero Banner */}
      <section className="bg-[#1E964F] text-white">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10 sm:py-12 text-center">
          <div className="text-xs font-medium text-[#D5F0DF] flex items-center justify-center gap-2">
            <span>Innovative Mess</span>
            <span aria-hidden="true">/</span>
            <span>Admin Dashboard</span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight mt-2 text-balance">
            Admin Dashboard &amp; Sales
          </h1>
          <p className="text-sm text-[#D7ECE0] mt-2 max-w-xl mx-auto">
            Payment confirmations, daily food sales, and menu management
          </p>
        </div>
      </section>

      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-9 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#4A5B51]">
            Review confirmed M-Pesa sales for today.
          </p>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => setAdminEditorOpen((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-sm font-semibold bg-[#1E964F] text-white hover:bg-[#146B38] rounded-lg shadow-[0_1px_2px_rgba(20,74,42,0.12)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
              <span>{adminEditorOpen ? 'Hide Menu Editor' : 'Manage Menu'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-sm font-medium bg-white hover:bg-[#EBF6EF] text-[#1B2720] rounded-lg shadow-[0_1px_2px_rgba(20,74,42,0.06)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4 text-[#1E964F]" aria-hidden="true" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-sm font-medium bg-[#EBF6EF] hover:bg-[#D7ECE0] text-[#1E964F] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Admin-Only Menu Editor */}
        {adminEditorOpen && (
          <section className="card-soft overflow-hidden">
            <div className="px-6 py-4 bg-[#EBF6EF] border-b border-[#D2E4D9] flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-[#1E964F]">
                  Admin Menu Management
                </h2>
                <p className="text-xs text-[#4A5B51] mt-0.5">
                  Edits sync live to the Order Menu.
                </p>
              </div>
            </div>

            <div className="p-6 space-y-5">
              {adminError && (
                <p className="text-xs font-medium text-[#B43E32] bg-[#FCF3F2] border border-[#F0D5D2] rounded-lg px-3.5 py-2.5">
                  {adminError}
                </p>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#DCE8E0] text-xs font-semibold text-[#4A5B51]">
                      <th className="py-2.5 pr-4">Dish Name</th>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3 text-right">Price (KES)</th>
                      <th className="py-2.5 px-3 text-right">Daily Stock</th>
                      <th className="py-2.5 pl-3 text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBF6EF]">
                    {menu.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2.5 pr-4">
                          <input
                            type="text"
                            defaultValue={item.name}
                            onBlur={(e) => {
                              const val = e.target.value.trim();
                              if (val && val !== item.name) {
                                onUpdateMenuItem(item.id, { name: val });
                              }
                            }}
                            className="w-full min-w-[160px] px-3 py-1.5 text-sm border border-[#D2E4D9] rounded-lg bg-[#FAFDFB] text-[#1B2720] focus:outline-none focus:bg-white focus:border-[#1E964F]"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <select
                            value={item.category}
                            onChange={(e) =>
                              onUpdateMenuItem(item.id, {
                                category: e.target.value as MenuCategory,
                              })
                            }
                            className="px-3 py-1.5 text-sm border border-[#D2E4D9] rounded-lg bg-[#FAFDFB] text-[#1B2720] focus:outline-none focus:bg-white focus:border-[#1E964F]"
                          >
                            <option value="Mains">Mains</option>
                            <option value="Breads & Snacks">Breads & Snacks</option>
                            <option value="Drinks">Drinks</option>
                          </select>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <input
                            type="number"
                            min={1}
                            defaultValue={item.price}
                            onBlur={(e) => {
                              const val = Number(e.target.value);
                              if (Number.isFinite(val) && val > 0 && val !== item.price) {
                                onUpdateMenuItem(item.id, { price: val });
                              }
                            }}
                            className="w-24 text-right font-mono px-3 py-1.5 text-sm border border-[#D2E4D9] rounded-lg bg-[#FAFDFB] text-[#1B2720] focus:outline-none focus:bg-white focus:border-[#1E964F] tabular-nums"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <input
                            type="number"
                            min={item.soldCount}
                            defaultValue={item.initialStock}
                            onBlur={(e) => {
                              const val = Number(e.target.value);
                              if (
                                Number.isFinite(val) &&
                                val >= item.soldCount &&
                                val !== item.initialStock
                              ) {
                                onUpdateMenuItem(item.id, { initialStock: val });
                              }
                            }}
                            className="w-24 text-right font-mono px-3 py-1.5 text-sm border border-[#D2E4D9] rounded-lg bg-[#FAFDFB] text-[#1B2720] focus:outline-none focus:bg-white focus:border-[#1E964F] tabular-nums"
                          />
                        </td>
                        <td className="py-2.5 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => onDeleteMenuItem(item.id)}
                            aria-label={`Delete ${item.name}`}
                            className="p-2 text-[#64756B] hover:text-[#B43E32] rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <form
                onSubmit={handleAddDish}
                className="pt-5 border-t border-[#DCE8E0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-end"
              >
                <div>
                  <label className="block text-xs font-medium text-[#4A5B51] mb-1.5">
                    New Dish Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Pilau"
                    className="w-full px-3 py-2 text-sm border border-[#D2E4D9] rounded-lg bg-[#FAFDFB] text-[#1B2720] placeholder:text-[#7F8F85] focus:outline-none focus:bg-white focus:border-[#1E964F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A5B51] mb-1.5">
                    Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as MenuCategory)}
                    className="w-full px-3 py-2 text-sm border border-[#D2E4D9] rounded-lg bg-[#FAFDFB] text-[#1B2720] focus:outline-none focus:bg-white focus:border-[#1E964F]"
                  >
                    <option value="Mains">Mains</option>
                    <option value="Breads & Snacks">Breads & Snacks</option>
                    <option value="Drinks">Drinks</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A5B51] mb-1.5">
                    Price (KES)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#D2E4D9] rounded-lg bg-[#FAFDFB] text-[#1B2720] focus:outline-none focus:bg-white focus:border-[#1E964F] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A5B51] mb-1.5">
                    Daily Stock
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={newStock}
                    onChange={(e) => setNewStock(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#D2E4D9] rounded-lg bg-[#FAFDFB] text-[#1B2720] focus:outline-none focus:bg-white focus:border-[#1E964F] tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 text-sm font-semibold text-white bg-[#1E964F] hover:bg-[#146B38] rounded-lg shadow-[0_1px_2px_rgba(20,74,42,0.12)] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add Dish</span>
                </button>
              </form>
            </div>
          </section>
        )}

        {/* 3 Simple KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="card-soft p-5 sm:p-6">
            <p className="text-xs font-medium text-[#64756B]">Confirmed Sales Today</p>
            <p className="font-mono text-2xl font-semibold text-[#1E964F] mt-2 tabular-nums">
              {formatCurrency(summary.totalSales)}
            </p>
          </div>

          <div className="card-soft p-5 sm:p-6">
            <p className="text-xs font-medium text-[#64756B]">Meals Sold Today</p>
            <p className="font-mono text-2xl font-semibold text-[#1B2720] mt-2 tabular-nums">
              {summary.portionsSold} portions
            </p>
          </div>

          <div className="card-soft p-5 sm:p-6">
            <p className="text-xs font-medium text-[#64756B]">Confirmed Orders</p>
            <p className="font-mono text-2xl font-semibold text-[#1E964F] mt-2 tabular-nums">
              {summary.confirmedCount}
            </p>
          </div>
        </div>

        {/* Simple Visual Sales Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="card-soft overflow-hidden">
            <div className="px-6 py-4 border-b border-[#EBF6EF]">
              <h2 className="font-display text-base font-semibold text-[#1B2720]">
                Food Sold Today
              </h2>
              <p className="text-xs text-[#64756B] mt-0.5">
                Portions and total value sold per dish
              </p>
            </div>
            <div className="p-6">
              {dishSales.length === 0 ? (
                <p className="text-sm text-[#64756B] py-8 text-center">No meals sold yet today.</p>
              ) : (
                <div className="space-y-4">
                  {dishSales.map((dish) => {
                    const widthPct = Math.max(6, Math.round((dish.qty / maxDishQty) * 100));
                    return (
                      <div key={dish.id}>
                        <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                          <span className="font-semibold text-[#1B2720] truncate">{dish.name}</span>
                          <span className="font-mono text-[#64756B] tabular-nums shrink-0">
                            <strong className="text-[#1B2720]">{dish.qty}</strong> ·{' '}
                            {formatCurrency(dish.revenue)}
                          </span>
                        </div>
                        <div className="h-3 bg-[#EBF6EF] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#1E964F] rounded-full"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          <section className="card-soft overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-[#EBF6EF]">
              <h2 className="font-display text-base font-semibold text-[#1B2720]">
                Sales Breakdown by Category
              </h2>
              <p className="text-xs text-[#64756B] mt-0.5">
                Share of today&apos;s food sales across categories
              </p>
            </div>
            <div className="p-6 flex-1 flex flex-col">
              {categoryBreakdown.items.length === 0 ? (
                <p className="text-sm text-[#64756B] py-8 text-center">
                  No category sales data yet.
                </p>
              ) : (
                <div className="flex-1 flex flex-col sm:flex-row items-center justify-center gap-8 py-2">
                  <div className="relative w-40 h-40 shrink-0">
                    <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90" aria-hidden="true">
                      <circle
                        cx="70"
                        cy="70"
                        r={radius}
                        fill="none"
                        stroke="#EBF6EF"
                        strokeWidth="18"
                      />
                      {categoryBreakdown.items.map((slice) => {
                        const fraction =
                          categoryBreakdown.totalRevenue > 0
                            ? slice.revenue / categoryBreakdown.totalRevenue
                            : 0;
                        const dash = fraction * circumference;
                        const strokeDashoffset = -offsetAccum;
                        offsetAccum += dash;
                        return (
                          <circle
                            key={slice.category}
                            cx="70"
                            cy="70"
                            r={radius}
                            fill="none"
                            stroke={slice.color}
                            strokeWidth="18"
                            strokeDasharray={`${dash} ${circumference}`}
                            strokeDashoffset={strokeDashoffset}
                          />
                        );
                      })}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-[11px] text-[#64756B]">Total</span>
                      <span className="font-mono text-sm font-semibold text-[#1B2720] tabular-nums">
                        {formatCurrency(categoryBreakdown.totalRevenue)}
                      </span>
                    </div>
                  </div>

                  <div className="w-full max-w-xs space-y-3.5">
                    {categoryBreakdown.items.map((slice) => (
                      <div
                        key={slice.category}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-3 h-3 rounded-sm shrink-0"
                            style={{ backgroundColor: slice.color }}
                            aria-hidden="true"
                          />
                          <span className="text-[#1B2720] font-medium truncate">
                            {slice.category}
                          </span>
                        </div>
                        <div className="font-mono text-xs text-[#64756B] tabular-nums shrink-0">
                          <strong className="text-[#1B2720]">{slice.pct}%</strong> ·{' '}
                          {formatCurrency(slice.revenue)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Simple Transaction History Log */}
        <section className="card-soft overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EBF6EF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-[#1B2720]">
              Transaction Log
            </h2>

            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#188043]">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>All payments confirmed</span>
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DCE8E0] bg-[#F0F6F2] text-xs font-semibold text-[#4A5B51]">
                  <th className="py-3 px-6">Ticket</th>
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Items</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBF6EF]">
                {visibleOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-sm text-[#64756B]">
                      No transactions in this view.
                    </td>
                  </tr>
                ) : (
                  visibleOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#F6F9F7] transition-colors">
                      <td className="py-3.5 px-6 font-mono font-semibold text-[#1B2720] tabular-nums whitespace-nowrap">
                        #{order.ticketNumber}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#64756B] tabular-nums whitespace-nowrap">
                        {formatTime(order.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 text-[#1B2720] whitespace-nowrap">
                        {order.customerName}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#4A5B51] max-w-[260px] truncate">
                        {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                      </td>
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                        <span className="text-[#1E964F] font-medium">
                          {order.paymentMethod} · {order.paymentStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-[#1B2720] tabular-nums whitespace-nowrap">
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        {order.orderStatus === 'Ready for Pickup' ? (
                          <button
                            type="button"
                            disabled={busyId === order.id}
                            onClick={() => handlePickup(order.id)}
                            className="px-3 py-1.5 text-xs font-semibold text-[#1E964F] bg-[#EBF6EF] hover:bg-[#D7ECE0] rounded-lg transition-colors cursor-pointer"
                          >
                            Picked Up
                          </button>
                        ) : (
                          <span className="text-xs text-[#64756B]">{order.orderStatus}</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
