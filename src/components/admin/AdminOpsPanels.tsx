import { useMemo, useState } from 'react';
import {
  Bell,
  CheckCheck,
  Download,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UserCheck,
  UserX,
} from 'lucide-react';
import type {
  ActivityLog,
  MenuItem,
  NotificationItem,
  Order,
  PaymentRecord,
  PermissionSet,
  RoleDefinition,
  StaffUser,
  SystemSettings,
} from '../../types';
import { formatCurrency, formatElapsed, formatTime } from '../../utils/format';

// ---------- 6. Staff and User Management ----------

interface StaffPanelProps {
  staff: StaffUser[];
  roles: RoleDefinition[];
  onAddStaff: (user: Omit<StaffUser, 'id' | 'addedAt'>) => void;
  onUpdateStaff: (id: string, updates: Partial<Pick<StaffUser, 'name' | 'email' | 'roleId' | 'active'>>) => void;
  onDeleteStaff: (id: string) => void;
}

export function StaffPanel({
  staff,
  roles,
  onAddStaff,
  onUpdateStaff,
  onDeleteStaff,
}: StaffPanelProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [roleId, setRoleId] = useState(roles[1]?.id ?? roles[0]?.id ?? 'role-kitchen');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return staff;
    return staff.filter(
      (s) => s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q)
    );
  }, [staff, search]);

  const roleName = (id: string) => roles.find((r) => r.id === id)?.name ?? 'Staff';

  return (
    <div className="space-y-6">
      <div className="card-soft p-6">
        <h2 className="font-display text-base font-semibold text-[#1B2720] mb-4">
          Add Staff or Admin User
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || !email.trim()) return;
            onAddStaff({
              name: name.trim(),
              email: email.trim().toLowerCase(),
              roleId,
              active: true,
            });
            setName('');
            setEmail('');
          }}
          className="grid grid-cols-1 md:grid-cols-[1fr_1fr_180px_auto] gap-3 items-end"
        >
          <div>
            <label htmlFor="staff-name" className="block text-xs font-medium text-[#4A5B51] mb-1">
              Full Name
            </label>
            <input
              id="staff-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Mary Wanjiku"
              className="w-full px-3.5 py-2 text-sm bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg focus:outline-none focus:border-[#1E964F]"
            />
          </div>
          <div>
            <label htmlFor="staff-email" className="block text-xs font-medium text-[#4A5B51] mb-1">
              Email Address
            </label>
            <input
              id="staff-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staff@mess.ac.ke"
              className="w-full px-3.5 py-2 text-sm bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg focus:outline-none focus:border-[#1E964F]"
            />
          </div>
          <div>
            <label htmlFor="staff-role" className="block text-xs font-medium text-[#4A5B51] mb-1">
              Role
            </label>
            <select
              id="staff-role"
              value={roleId}
              onChange={(e) => setRoleId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg focus:outline-none focus:border-[#1E964F]"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[38px] text-sm font-semibold text-white bg-[#188043] hover:bg-[#146B38] rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add User</span>
          </button>
        </form>
      </div>

      <div className="card-soft overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EBF6EF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-[#1B2720]">
            Staff Directory ({filtered.length})
          </h2>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#64756B] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search staff..."
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg focus:outline-none focus:border-[#1E964F]"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F6F9F7] text-xs font-semibold text-[#4A5B51] border-b border-[#EBF6EF]">
              <tr>
                <th className="px-6 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EBF6EF]">
              {filtered.map((member) => (
                <tr key={member.id} className="hover:bg-[#FAFDFB]">
                  <td className="px-6 py-3.5 font-medium text-[#1B2720]">{member.name}</td>
                  <td className="px-4 py-3.5 text-[#4A5B51]">{member.email}</td>
                  <td className="px-4 py-3.5">
                    <select
                      value={member.roleId}
                      onChange={(e) => onUpdateStaff(member.id, { roleId: e.target.value })}
                      className="px-2.5 py-1 text-xs bg-[#FAFDFB] border border-[#D2E4D9] rounded-md text-[#1B2720]"
                    >
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`text-xs font-semibold ${
                        member.active ? 'text-[#188043]' : 'text-[#B43E32]'
                      }`}
                    >
                      {member.active ? 'Active' : 'Inactive'} · {roleName(member.roleId)}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => onUpdateStaff(member.id, { active: !member.active })}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#188043] bg-[#EBF6EF] hover:bg-[#D7ECE0] rounded-md cursor-pointer"
                    >
                      {member.active ? (
                        <UserX className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{member.active ? 'Deactivate' : 'Activate'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteStaff(member.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#B43E32] bg-[#FCF3F2] hover:bg-[#F7E3E0] rounded-md cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ---------- 7. Customer Management ----------

interface CustomersPanelProps {
  orders: Order[];
}

export function CustomersPanel({ orders }: CustomersPanelProps) {
  const [search, setSearch] = useState('');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const customers = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        name: string;
        phoneMasked: string;
        orderCount: number;
        totalSpent: number;
        lastOrderAt: string;
        orders: Order[];
      }
    >();
    orders.forEach((ord) => {
      const key = `${ord.customerName.toLowerCase()}__${ord.phoneMasked}`;
      const existing = map.get(key);
      if (existing) {
        existing.orderCount += 1;
        existing.totalSpent += ord.totalAmount;
        existing.orders.push(ord);
        if (new Date(ord.createdAt).getTime() > new Date(existing.lastOrderAt).getTime()) {
          existing.lastOrderAt = ord.createdAt;
        }
      } else {
        map.set(key, {
          key,
          name: ord.customerName,
          phoneMasked: ord.phoneMasked,
          orderCount: 1,
          totalSpent: ord.totalAmount,
          lastOrderAt: ord.createdAt,
          orders: [ord],
        });
      }
    });
    const list = Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (c) => c.name.toLowerCase().includes(q) || c.phoneMasked.toLowerCase().includes(q)
    );
  }, [orders, search]);

  const selected = customers.find((c) => c.key === selectedKey) ?? null;

  return (
    <div className="space-y-6">
      <div className="card-soft overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EBF6EF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#1B2720]">
              Customers ({customers.length})
            </h2>
            <p className="text-xs text-[#64756B]">Compiled automatically from placed orders.</p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#64756B] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer..."
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg focus:outline-none focus:border-[#1E964F]"
            />
          </div>
        </div>

        {customers.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#64756B]">
            No customer records yet. Customers appear here once orders are placed.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F6F9F7] text-xs font-semibold text-[#4A5B51] border-b border-[#EBF6EF]">
                <tr>
                  <th className="px-6 py-3">Customer</th>
                  <th className="px-4 py-3">Phone (Masked)</th>
                  <th className="px-4 py-3">Orders</th>
                  <th className="px-4 py-3">Total Spent</th>
                  <th className="px-4 py-3">Last Order</th>
                  <th className="px-6 py-3 text-right">History</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBF6EF]">
                {customers.map((c) => (
                  <tr key={c.key} className="hover:bg-[#FAFDFB]">
                    <td className="px-6 py-3.5 font-medium text-[#1B2720]">{c.name}</td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[#4A5B51]">{c.phoneMasked}</td>
                    <td className="px-4 py-3.5 font-mono tabular-nums">{c.orderCount}</td>
                    <td className="px-4 py-3.5 font-mono font-semibold text-[#188043] tabular-nums">
                      {formatCurrency(c.totalSpent)}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#64756B]">
                      {formatElapsed(c.lastOrderAt)}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedKey(selectedKey === c.key ? null : c.key)}
                        className="px-3 py-1.5 text-xs font-semibold text-[#188043] bg-[#EBF6EF] hover:bg-[#D7ECE0] rounded-md cursor-pointer"
                      >
                        {selectedKey === c.key ? 'Hide' : 'View Orders'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <div className="card-soft p-6 space-y-3">
          <h3 className="font-display text-base font-semibold text-[#1B2720]">
            Order History — {selected.name}
          </h3>
          <ul className="divide-y divide-[#EBF6EF] text-sm">
            {selected.orders.map((ord) => (
              <li key={ord.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono font-semibold text-[#1B2720]">#{ord.ticketNumber}</span>
                  <span className="text-[#4A5B51] ml-2">
                    {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-[#64756B]">{formatTime(ord.createdAt)}</span>
                  <span className="font-semibold text-[#188043]">{ord.orderStatus}</span>
                  <span className="font-mono font-semibold tabular-nums text-[#1B2720]">
                    {formatCurrency(ord.totalAmount)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ---------- 8. Sales and Revenue Reports ----------

interface ReportsPanelProps {
  menu: MenuItem[];
  orders: Order[];
  payments: PaymentRecord[];
}

export function ReportsPanel({ menu, orders, payments }: ReportsPanelProps) {
  const analytics = useMemo(() => {
    const confirmedTotal = payments
      .filter((p) => p.status === 'Confirmed')
      .reduce((sum, p) => sum + p.amount, 0);
    const refundedTotal = payments
      .filter((p) => p.status === 'Refunded')
      .reduce((sum, p) => sum + p.amount, 0);
    const avgOrder = orders.length > 0 ? confirmedTotal / orders.length : 0;

    const byDish = new Map<string, { name: string; qty: number; revenue: number }>();
    const byCategory = new Map<string, number>();

    orders.forEach((ord) => {
      ord.items.forEach((line) => {
        const current = byDish.get(line.itemId) ?? { name: line.name, qty: 0, revenue: 0 };
        current.qty += line.quantity;
        current.revenue += line.quantity * line.unitPrice;
        byDish.set(line.itemId, current);

        const dish = menu.find((m) => m.id === line.itemId);
        const cat = dish?.category ?? 'Other';
        byCategory.set(cat, (byCategory.get(cat) ?? 0) + line.quantity * line.unitPrice);
      });
    });

    const topDishes = Array.from(byDish.values()).sort((a, b) => b.revenue - a.revenue);
    const maxDishRevenue = Math.max(1, ...topDishes.map((d) => d.revenue));
    const categoryBreakdown = Array.from(byCategory.entries()).sort((a, b) => b[1] - a[1]);
    const maxCatRevenue = Math.max(1, ...categoryBreakdown.map(([, rev]) => rev));

    return {
      confirmedTotal,
      refundedTotal,
      avgOrder,
      topDishes,
      maxDishRevenue,
      categoryBreakdown,
      maxCatRevenue,
    };
  }, [menu, orders, payments]);

  const exportCsv = () => {
    const headers = ['Ticket', 'Customer', 'Method', 'Status', 'Amount (KES)', 'Created At'];
    const rows = orders.map((o) => [
      `#${o.ticketNumber}`,
      `"${o.customerName.replace(/"/g, '""')}"`,
      o.paymentMethod,
      o.paymentStatus,
      String(o.totalAmount),
      o.createdAt,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `innovative-mess-sales-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#1B2720]">
            Sales &amp; Revenue Overview
          </h2>
          <p className="text-xs text-[#64756B]">
            Real-time M-Pesa sales performance and dish demand summary.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={orders.length === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#188043] hover:bg-[#146B38] disabled:bg-[#D2E4D9] disabled:text-[#64756B] rounded-lg cursor-pointer"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Export CSV Report</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="card-soft p-5">
          <p className="text-xs font-medium text-[#64756B]">Net Confirmed Revenue</p>
          <p className="font-mono text-2xl font-bold text-[#188043] mt-1 tabular-nums">
            {formatCurrency(analytics.confirmedTotal)}
          </p>
        </div>
        <div className="card-soft p-5">
          <p className="text-xs font-medium text-[#64756B]">Average Order Value</p>
          <p className="font-mono text-2xl font-bold text-[#1B2720] mt-1 tabular-nums">
            {formatCurrency(analytics.avgOrder)}
          </p>
        </div>
        <div className="card-soft p-5">
          <p className="text-xs font-medium text-[#64756B]">Refunded Total</p>
          <p className="font-mono text-2xl font-bold text-[#B43E32] mt-1 tabular-nums">
            {formatCurrency(analytics.refundedTotal)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-soft p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-[#1B2720]">
            Revenue by Category
          </h3>
          {analytics.categoryBreakdown.length === 0 ? (
            <p className="text-sm text-[#64756B]">No sales recorded yet.</p>
          ) : (
            <div className="space-y-3.5">
              {analytics.categoryBreakdown.map(([cat, rev]) => (
                <div key={cat} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-[#1B2720]">{cat}</span>
                    <span className="font-mono font-semibold text-[#188043] tabular-nums">
                      {formatCurrency(rev)}
                    </span>
                  </div>
                  <div className="h-2.5 bg-[#EBF6EF] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#1E964F] rounded-full transition-all"
                      style={{ width: `${Math.max(4, (rev / analytics.maxCatRevenue) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card-soft p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-[#1B2720]">Top Selling Dishes</h3>
          {analytics.topDishes.length === 0 ? (
            <p className="text-sm text-[#64756B]">No dishes sold yet.</p>
          ) : (
            <div className="space-y-3.5">
              {analytics.topDishes.slice(0, 6).map((dish) => (
                <div key={dish.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm gap-2">
                    <span className="font-medium text-[#1B2720] truncate">
                      {dish.name}{' '}
                      <span className="text-xs text-[#64756B]">({dish.qty} sold)</span>
                    </span>
                    <span className="font-mono font-semibold text-[#1B2720] tabular-nums shrink-0">
                      {formatCurrency(dish.revenue)}
                    </span>
                  </div>
                  <div className="h-2.5 bg-[#EBF6EF] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#CEB268] rounded-full transition-all"
                      style={{ width: `${Math.max(4, (dish.revenue / analytics.maxDishRevenue) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- 9. Inventory and Stock Management ----------

interface InventoryPanelProps {
  menu: MenuItem[];
  lowStockThreshold: number;
  onRestock: (itemId: string, addQty: number) => void;
  onSetStock: (itemId: string, initialStock: number) => void;
  onResetSoldCounts: () => void;
}

export function InventoryPanel({
  menu,
  lowStockThreshold,
  onRestock,
  onSetStock,
  onResetSoldCounts,
}: InventoryPanelProps) {
  const lowCount = menu.filter(
    (m) => Math.max(0, m.initialStock - m.soldCount) <= lowStockThreshold
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#1B2720]">
            Inventory &amp; Stock Control
          </h2>
          <p className="text-xs text-[#64756B]">
            {lowCount} item{lowCount === 1 ? '' : 's'} at or below the low-stock threshold (
            {lowStockThreshold}).
          </p>
        </div>
        <button
          type="button"
          onClick={onResetSoldCounts}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-[#188043] bg-[#EBF6EF] hover:bg-[#D7ECE0] rounded-lg cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset Daily Sold Counts</span>
        </button>
      </div>

      <div className="card-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F6F9F7] text-xs font-semibold text-[#4A5B51] border-b border-[#EBF6EF]">
              <tr>
                <th className="px-6 py-3">Meal Item</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Remaining / Total</th>
                <th className="px-4 py-3">Level</th>
                <th className="px-6 py-3 text-right">Quick Restock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EBF6EF]">
              {menu.map((item) => {
                const remaining = Math.max(0, item.initialStock - item.soldCount);
                const pct =
                  item.initialStock > 0
                    ? Math.min(100, Math.round((remaining / item.initialStock) * 100))
                    : 0;
                const isOut = remaining === 0;
                const isLow = !isOut && remaining <= lowStockThreshold;
                return (
                  <tr key={item.id} className="hover:bg-[#FAFDFB]">
                    <td className="px-6 py-3.5 font-medium text-[#1B2720]">{item.name}</td>
                    <td className="px-4 py-3.5 text-[#4A5B51]">{item.category}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-mono font-semibold tabular-nums ${
                            isOut
                              ? 'text-[#B43E32]'
                              : isLow
                                ? 'text-[#B46A1A]'
                                : 'text-[#188043]'
                          }`}
                        >
                          {remaining}
                        </span>
                        <span className="text-[#64756B]">/</span>
                        <input
                          type="number"
                          min={0}
                          value={item.initialStock}
                          onChange={(e) =>
                            onSetStock(item.id, Math.max(0, Math.round(Number(e.target.value) || 0)))
                          }
                          className="w-16 px-2 py-1 text-xs font-mono bg-[#FAFDFB] border border-[#D2E4D9] rounded"
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3.5 w-40">
                      <div className="h-2 bg-[#EBF6EF] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isOut ? 'bg-[#B43E32]' : isLow ? 'bg-[#D69236]' : 'bg-[#1E964F]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-[#64756B] mt-1">
                        {isOut ? 'Out of stock' : isLow ? 'Low stock' : `${pct}% left`}
                      </p>
                    </td>
                    <td className="px-6 py-3.5 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => onRestock(item.id, 10)}
                        className="px-2.5 py-1.5 text-xs font-semibold text-[#188043] bg-[#EBF6EF] hover:bg-[#D7ECE0] rounded-md cursor-pointer"
                      >
                        +10
                      </button>
                      <button
                        type="button"
                        onClick={() => onRestock(item.id, 25)}
                        className="px-2.5 py-1.5 text-xs font-semibold text-white bg-[#188043] hover:bg-[#146B38] rounded-md cursor-pointer"
                      >
                        +25
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ---------- 10. Notifications ----------

interface NotificationsPanelProps {
  notifications: NotificationItem[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onClearAll: () => void;
}

export function NotificationsPanel({
  notifications,
  onMarkRead,
  onMarkAllRead,
  onClearAll,
}: NotificationsPanelProps) {
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#4A5B51]">
          {unreadCount} unread notification{unreadCount === 1 ? '' : 's'}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={unreadCount === 0}
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#188043] bg-[#EBF6EF] hover:bg-[#D7ECE0] disabled:opacity-50 rounded-lg cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Mark All Read</span>
          </button>
          <button
            type="button"
            disabled={notifications.length === 0}
            onClick={onClearAll}
            className="px-3.5 py-2 text-xs font-semibold text-[#B43E32] bg-[#FCF3F2] hover:bg-[#F7E3E0] disabled:opacity-50 rounded-lg cursor-pointer"
          >
            Clear All
          </button>
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="card-soft p-12 text-center space-y-2">
          <Bell className="w-8 h-8 text-[#58A878] mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#1B2720]">All caught up</p>
          <p className="text-xs text-[#64756B]">
            New order alerts, low-stock notices, and payment updates appear here.
          </p>
        </div>
      ) : (
        <div className="card-soft divide-y divide-[#EBF6EF] overflow-hidden">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`px-6 py-4 flex items-start justify-between gap-4 ${
                n.read ? 'bg-white' : 'bg-[#F0F8F3]'
              }`}
            >
              <div>
                <p className="text-sm font-semibold text-[#1B2720]">{n.title}</p>
                <p className="text-xs text-[#4A5B51] mt-0.5">{n.message}</p>
                <p className="text-[11px] text-[#64756B] mt-1">{formatElapsed(n.createdAt)}</p>
              </div>
              {!n.read && (
                <button
                  type="button"
                  onClick={() => onMarkRead(n.id)}
                  className="px-2.5 py-1 text-xs font-semibold text-[#188043] bg-white border border-[#D2E4D9] rounded-md hover:bg-[#EBF6EF] cursor-pointer shrink-0"
                >
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- 11. System Settings ----------

interface SettingsPanelProps {
  settings: SystemSettings;
  onSaveSettings: (next: SystemSettings) => void;
  onResetMenu: () => void;
}

export function SettingsPanel({ settings, onSaveSettings, onResetMenu }: SettingsPanelProps) {
  const [draft, setDraft] = useState<SystemSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSaveSettings({
          ...draft,
          messName: draft.messName.trim() || 'Innovative Mess',
          estimatedPrepMinutes: Math.max(1, Math.min(120, Math.round(draft.estimatedPrepMinutes))),
          lowStockThreshold: Math.max(0, Math.min(500, Math.round(draft.lowStockThreshold))),
        });
        setSavedNotice(true);
        window.setTimeout(() => setSavedNotice(false), 2500);
      }}
      className="max-w-2xl space-y-6"
    >
      <div className="card-soft p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-[#1B2720]">Dining Hall Identity</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-name" className="block text-xs font-medium text-[#4A5B51] mb-1">
              Mess Name
            </label>
            <input
              id="set-name"
              type="text"
              value={draft.messName}
              onChange={(e) => setDraft({ ...draft, messName: e.target.value })}
              className="w-full px-3.5 py-2 text-sm bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg focus:outline-none focus:border-[#1E964F]"
            />
          </div>
          <div>
            <label htmlFor="set-till" className="block text-xs font-medium text-[#4A5B51] mb-1">
              M-Pesa Paybill / Till
            </label>
            <input
              id="set-till"
              type="text"
              value={draft.mpesaPaybillOrTill}
              onChange={(e) => setDraft({ ...draft, mpesaPaybillOrTill: e.target.value })}
              className="w-full px-3.5 py-2 text-sm font-mono bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg focus:outline-none focus:border-[#1E964F]"
            />
          </div>
        </div>
        <div>
          <label htmlFor="set-tag" className="block text-xs font-medium text-[#4A5B51] mb-1">
            Customer Banner Tagline
          </label>
          <input
            id="set-tag"
            type="text"
            value={draft.tagline}
            onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
            className="w-full px-3.5 py-2 text-sm bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg focus:outline-none focus:border-[#1E964F]"
          />
        </div>
      </div>

      <div className="card-soft p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-[#1B2720]">Operations</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-prep" className="block text-xs font-medium text-[#4A5B51] mb-1">
              Estimated Prep Time (mins)
            </label>
            <input
              id="set-prep"
              type="number"
              min={1}
              max={120}
              value={draft.estimatedPrepMinutes}
              onChange={(e) =>
                setDraft({ ...draft, estimatedPrepMinutes: Number(e.target.value) || 10 })
              }
              className="w-full px-3.5 py-2 text-sm font-mono bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg focus:outline-none focus:border-[#1E964F]"
            />
          </div>
          <div>
            <label htmlFor="set-low" className="block text-xs font-medium text-[#4A5B51] mb-1">
              Low-Stock Alert Threshold
            </label>
            <input
              id="set-low"
              type="number"
              min={0}
              max={500}
              value={draft.lowStockThreshold}
              onChange={(e) =>
                setDraft({ ...draft, lowStockThreshold: Number(e.target.value) || 0 })
              }
              className="w-full px-3.5 py-2 text-sm font-mono bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg focus:outline-none focus:border-[#1E964F]"
            />
          </div>
        </div>

        <label className="flex items-center justify-between gap-3 py-2 cursor-pointer">
          <div>
            <p className="text-sm font-medium text-[#1B2720]">Customer Ordering Open</p>
            <p className="text-xs text-[#64756B]">
              Pause to temporarily prevent new M-Pesa orders from the Customer screen.
            </p>
          </div>
          <input
            type="checkbox"
            checked={draft.orderingOpen}
            onChange={(e) => setDraft({ ...draft, orderingOpen: e.target.checked })}
            className="w-5 h-5 accent-[#188043]"
          />
        </label>

        <label className="flex items-center justify-between gap-3 py-2 cursor-pointer border-t border-[#EBF6EF]">
          <div>
            <p className="text-sm font-medium text-[#1B2720]">Kitchen Queue Accepting Orders</p>
            <p className="text-xs text-[#64756B]">Reflects live kitchen station availability.</p>
          </div>
          <input
            type="checkbox"
            checked={draft.kitchenAccepting}
            onChange={(e) => setDraft({ ...draft, kitchenAccepting: e.target.checked })}
            className="w-5 h-5 accent-[#188043]"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onResetMenu}
          className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] text-xs font-semibold text-[#188043] bg-[#EBF6EF] hover:bg-[#D7ECE0] rounded-lg cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset Starter Menu</span>
        </button>

        <div className="flex items-center gap-3">
          {savedNotice && (
            <span className="text-xs font-semibold text-[#188043]">Settings saved</span>
          )}
          <button
            type="submit"
            className="px-5 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#188043] hover:bg-[#146B38] rounded-lg cursor-pointer"
          >
            Save Settings
          </button>
        </div>
      </div>
    </form>
  );
}

// ---------- 12. User Roles and Permissions ----------

const PERMISSION_LABELS: Array<{ key: keyof PermissionSet; label: string }> = [
  { key: 'manageMenu', label: 'Manage Menu & Categories' },
  { key: 'manageInventory', label: 'Manage Inventory & Stock' },
  { key: 'manageOrders', label: 'Manage Orders' },
  { key: 'manageKitchen', label: 'Process Kitchen Queue' },
  { key: 'managePayments', label: 'Manage M-Pesa Payments' },
  { key: 'manageStaff', label: 'Manage Staff & Users' },
  { key: 'manageSettings', label: 'Edit System Settings' },
  { key: 'viewReports', label: 'View Sales Reports' },
  { key: 'viewLogs', label: 'View Activity Logs' },
];

interface RolesPanelProps {
  roles: RoleDefinition[];
  onTogglePermission: (roleId: string, permKey: keyof PermissionSet) => void;
  onAddRole: (name: string, description: string) => void;
  onDeleteRole: (roleId: string) => void;
}

export function RolesPanel({
  roles,
  onTogglePermission,
  onAddRole,
  onDeleteRole,
}: RolesPanelProps) {
  const [roleName, setRoleName] = useState('');
  const [roleDesc, setRoleDesc] = useState('');

  return (
    <div className="space-y-6">
      <div className="card-soft p-6">
        <h2 className="font-display text-base font-semibold text-[#1B2720] mb-4">
          Create Custom Role
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!roleName.trim()) return;
            onAddRole(roleName.trim(), roleDesc.trim());
            setRoleName('');
            setRoleDesc('');
          }}
          className="grid grid-cols-1 md:grid-cols-[200px_1fr_auto] gap-3 items-end"
        >
          <div>
            <label htmlFor="role-name" className="block text-xs font-medium text-[#4A5B51] mb-1">
              Role Name
            </label>
            <input
              id="role-name"
              type="text"
              required
              value={roleName}
              onChange={(e) => setRoleName(e.target.value)}
              placeholder="e.g. Storekeeper"
              className="w-full px-3.5 py-2 text-sm bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg focus:outline-none focus:border-[#1E964F]"
            />
          </div>
          <div>
            <label htmlFor="role-desc" className="block text-xs font-medium text-[#4A5B51] mb-1">
              Description
            </label>
            <input
              id="role-desc"
              type="text"
              value={roleDesc}
              onChange={(e) => setRoleDesc(e.target.value)}
              placeholder="Brief responsibility summary"
              className="w-full px-3.5 py-2 text-sm bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg focus:outline-none focus:border-[#1E964F]"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[38px] text-sm font-semibold text-white bg-[#188043] hover:bg-[#146B38] rounded-lg cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Role</span>
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {roles.map((role) => (
          <div key={role.id} className="card-soft p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-semibold text-[#1B2720]">{role.name}</h3>
                <p className="text-xs text-[#64756B] mt-0.5">{role.description}</p>
              </div>
              {!role.isSystem && (
                <button
                  type="button"
                  onClick={() => onDeleteRole(role.id)}
                  className="text-xs font-medium text-[#B43E32] hover:underline cursor-pointer"
                >
                  Delete
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#EBF6EF]">
              {PERMISSION_LABELS.map((perm) => (
                <label
                  key={perm.key}
                  className="flex items-center justify-between gap-2 text-xs text-[#1B2720] py-1 cursor-pointer"
                >
                  <span>{perm.label}</span>
                  <input
                    type="checkbox"
                    checked={role.permissions[perm.key]}
                    disabled={role.id === 'role-admin'}
                    onChange={() => onTogglePermission(role.id, perm.key)}
                    className="w-4 h-4 accent-[#188043]"
                  />
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- 13. Activity Logs ----------

interface ActivityLogsPanelProps {
  logs: ActivityLog[];
  onClearLogs: () => void;
}

export function ActivityLogsPanel({ logs, onClearLogs }: ActivityLogsPanelProps) {
  const [areaFilter, setAreaFilter] = useState<'All' | ActivityLog['area']>('All');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((entry) => {
      if (areaFilter !== 'All' && entry.area !== areaFilter) return false;
      if (
        q &&
        !entry.action.toLowerCase().includes(q) &&
        !entry.actor.toLowerCase().includes(q) &&
        !entry.area.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [logs, areaFilter, search]);

  return (
    <div className="card-soft overflow-hidden">
      <div className="px-6 py-4 border-b border-[#EBF6EF] flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value as 'All' | ActivityLog['area'])}
            className="px-3 py-1.5 text-xs bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg"
          >
            {(['All', 'Orders', 'Menu', 'Inventory', 'Payments', 'Kitchen', 'Staff', 'Roles', 'Settings', 'Auth'] as const).map(
              (a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              )
            )}
          </select>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter logs..."
            className="px-3 py-1.5 text-xs bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg focus:outline-none focus:border-[#1E964F]"
          />
        </div>
        <button
          type="button"
          onClick={onClearLogs}
          disabled={logs.length === 0}
          className="text-xs font-semibold text-[#B43E32] hover:underline disabled:opacity-40 cursor-pointer self-start md:self-auto"
        >
          Clear Log History
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 text-center text-sm text-[#64756B]">No activity recorded yet.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F6F9F7] text-xs font-semibold text-[#4A5B51] border-b border-[#EBF6EF]">
              <tr>
                <th className="px-6 py-3">Time</th>
                <th className="px-4 py-3">Area</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-6 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EBF6EF]">
              {filtered.slice(0, 120).map((log) => (
                <tr key={log.id} className="hover:bg-[#FAFDFB]">
                  <td className="px-6 py-3 text-xs font-mono text-[#64756B] whitespace-nowrap">
                    {formatTime(log.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-[#188043]">{log.area}</td>
                  <td className="px-4 py-3 text-xs text-[#1B2720]">{log.actor}</td>
                  <td className="px-6 py-3 text-xs text-[#4A5B51]">{log.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
