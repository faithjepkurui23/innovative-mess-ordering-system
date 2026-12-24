import { useMemo, useState, type ComponentType } from 'react';
import {
  BarChart3,
  Bell,
  Boxes,
  Check,
  ChefHat,
  CreditCard,
  History,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  Pencil,
  Plus,
  Settings,
  Shield,
  ShoppingBag,
  Trash2,
  UserCog,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { DISH_IMAGE_PRESETS } from '../data/seed';
import type {
  ActivityLog,
  AdminSectionId,
  Category,
  MenuCategory,
  MenuItem,
  NotificationItem,
  Order,
  OrderStatus,
  PaymentRecord,
  PaymentStatus,
  PermissionSet,
  RoleDefinition,
  StaffUser,
  SystemSettings,
} from '../types';
import { formatCurrency, formatElapsed, formatTime } from '../utils/format';
import {
  ActivityLogsPanel,
  CustomersPanel,
  InventoryPanel,
  NotificationsPanel,
  ReportsPanel,
  RolesPanel,
  SettingsPanel,
  StaffPanel,
} from './admin/AdminOpsPanels';

interface AdminViewProps {
  adminName: string;
  menu: MenuItem[];
  categories: Category[];
  orders: Order[];
  payments: PaymentRecord[];
  staff: StaffUser[];
  roles: RoleDefinition[];
  notifications: NotificationItem[];
  activityLogs: ActivityLog[];
  settings: SystemSettings;
  onLogout: () => void;
  // Menu & Categories
  onAddMenuItem: (item: Omit<MenuItem, 'id' | 'soldCount' | 'availableStock'>) => void;
  onUpdateMenuItem: (
    itemId: string,
    updates: Partial<
      Pick<MenuItem, 'name' | 'category' | 'description' | 'price' | 'initialStock' | 'isAvailable' | 'imageUrl'>
    >
  ) => void;
  onDeleteMenuItem: (itemId: string) => void;
  onAddCategory: (name: string) => void;
  onUpdateCategory: (id: string, updates: Partial<Pick<Category, 'name' | 'isActive'>>) => void;
  onDeleteCategory: (id: string) => void;
  onResetMenu: () => void;
  // Orders & Kitchen
  onToggleOrderItemReady: (orderId: string, itemId: string) => void;
  onUpdateOrderStatus: (orderId: string, nextStatus: OrderStatus) => void;
  onDeleteOrder: (orderId: string) => void;
  // Payments
  onUpdatePaymentStatus: (paymentId: string, status: PaymentStatus) => void;
  // Inventory
  onRestockItem: (itemId: string, addQty: number) => void;
  onSetItemStock: (itemId: string, initialStock: number) => void;
  onResetSoldCounts: () => void;
  // Staff
  onAddStaff: (user: Omit<StaffUser, 'id' | 'addedAt'>) => void;
  onUpdateStaff: (id: string, updates: Partial<Pick<StaffUser, 'name' | 'email' | 'roleId' | 'active'>>) => void;
  onDeleteStaff: (id: string) => void;
  // Roles
  onTogglePermission: (roleId: string, permKey: keyof PermissionSet) => void;
  onAddRole: (name: string, description: string) => void;
  onDeleteRole: (roleId: string) => void;
  // Notifications & Logs & Settings
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onClearNotifications: () => void;
  onClearLogs: () => void;
  onSaveSettings: (next: SystemSettings) => void;
}

interface NavItem {
  id: AdminSectionId;
  label: string;
  subtitle: string;
  icon: ComponentType<{ className?: string }>;
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', subtitle: 'Daily performance & operations snapshot', icon: LayoutDashboard },
    ],
  },
  {
    title: 'Operations',
    items: [
      { id: 'orders', label: 'Orders', subtitle: 'Track and manage customer orders', icon: ShoppingBag },
      { id: 'kitchen', label: 'Kitchen', subtitle: 'Monitor live preparation queue', icon: ChefHat },
      { id: 'menu', label: 'Menu & Categories', subtitle: 'Manage dishes, prices, and categories', icon: UtensilsCrossed },
      { id: 'inventory', label: 'Inventory', subtitle: 'Daily stock levels and restocking', icon: Boxes },
    ],
  },
  {
    title: 'Finance & People',
    items: [
      { id: 'payments', label: 'Payments', subtitle: 'M-Pesa payment ledger and refunds', icon: CreditCard },
      { id: 'reports', label: 'Reports', subtitle: 'Sales breakdown and revenue exports', icon: BarChart3 },
      { id: 'customers', label: 'Customers', subtitle: 'Repeat diners and order history', icon: Users },
      { id: 'staff', label: 'Staff', subtitle: 'Team directory and account status', icon: UserCog },
    ],
  },
  {
    title: 'Administration',
    items: [
      { id: 'notifications', label: 'Notifications', subtitle: 'Order, stock, and payment alerts', icon: Bell },
      { id: 'roles', label: 'Roles & Permissions', subtitle: 'Access controls across staff roles', icon: Shield },
      { id: 'logs', label: 'Activity Logs', subtitle: 'Audit history of dining hall actions', icon: History },
      { id: 'settings', label: 'Settings', subtitle: 'Identity, M-Pesa till, and ordering rules', icon: Settings },
    ],
  },
];

const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

export function AdminView(props: AdminViewProps) {
  const {
    adminName,
    menu,
    categories,
    orders,
    payments,
    staff,
    roles,
    notifications,
    activityLogs,
    settings,
    onLogout,
  } = props;

  const [section, setSection] = useState<AdminSectionId>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Menu modal & category form
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [dishName, setDishName] = useState('');
  const [dishCategory, setDishCategory] = useState<MenuCategory>(categories[0]?.name ?? 'Mains');
  const [dishDesc, setDishDesc] = useState('');
  const [dishPrice, setDishPrice] = useState('80');
  const [dishStock, setDishStock] = useState('50');
  const [dishImage, setDishImage] = useState(DISH_IMAGE_PRESETS[0]?.url ?? '');
  const [newCategoryName, setNewCategoryName] = useState('');

  // Orders & Payments filters
  const [orderStatusFilter, setOrderStatusFilter] = useState<'All' | OrderStatus>('All');
  const [orderSearch, setOrderSearch] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<'All' | PaymentStatus>('All');
  const [paymentSearch, setPaymentSearch] = useState('');

  const unreadCount = notifications.filter((n) => !n.read).length;

  const stats = useMemo(() => {
    const confirmedRevenue = payments
      .filter((p) => p.status === 'Confirmed')
      .reduce((sum, p) => sum + p.amount, 0);
    const preparingCount = orders.filter((o) => o.orderStatus === 'Preparing').length;
    const readyCount = orders.filter((o) => o.orderStatus === 'Ready for Pickup').length;
    const pickedUpCount = orders.filter((o) => o.orderStatus === 'Picked Up').length;
    const activeOrders = preparingCount + readyCount;
    const mealsSold = orders.reduce(
      (sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0),
      0
    );
    const lowStockItems = menu.filter(
      (m) => Math.max(0, m.initialStock - m.soldCount) <= settings.lowStockThreshold
    );
    const avgOrder = orders.length > 0 ? confirmedRevenue / orders.length : 0;

    const categoryTotals = new Map<string, number>();
    orders.forEach((ord) => {
      ord.items.forEach((line) => {
        const dish = menu.find((m) => m.id === line.itemId);
        const cat = dish?.category ?? 'Other';
        categoryTotals.set(cat, (categoryTotals.get(cat) ?? 0) + line.unitPrice * line.quantity);
      });
    });
    const revenueByCategory = Array.from(categoryTotals.entries()).sort((a, b) => b[1] - a[1]);
    const maxCatRev = Math.max(1, ...revenueByCategory.map(([, rev]) => rev));

    return {
      confirmedRevenue,
      activeOrders,
      preparingCount,
      readyCount,
      pickedUpCount,
      mealsSold,
      lowStock: lowStockItems.length,
      lowStockItems,
      avgOrder,
      revenueByCategory,
      maxCatRev,
    };
  }, [orders, payments, menu, settings.lowStockThreshold]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'All' && o.orderStatus !== orderStatusFilter) return false;
      if (
        q &&
        !String(o.ticketNumber).includes(q) &&
        !o.customerName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [orders, orderStatusFilter, orderSearch]);

  const filteredPayments = useMemo(() => {
    const q = paymentSearch.trim().toLowerCase();
    return payments.filter((p) => {
      if (paymentStatusFilter !== 'All' && p.status !== paymentStatusFilter) return false;
      if (
        q &&
        !p.mpesaRef.toLowerCase().includes(q) &&
        !p.customerName.toLowerCase().includes(q) &&
        !String(p.ticketNumber).includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [payments, paymentStatusFilter, paymentSearch]);

  const activeKitchenOrders = useMemo(
    () => orders.filter((o) => o.orderStatus !== 'Picked Up'),
    [orders]
  );

  const openNewDish = () => {
    setEditingId(null);
    setDishName('');
    setDishCategory(categories[0]?.name ?? 'Mains');
    setDishDesc('');
    setDishPrice('80');
    setDishStock('50');
    setDishImage(DISH_IMAGE_PRESETS[0]?.url ?? '');
    setModalOpen(true);
  };

  const openEditDish = (item: MenuItem) => {
    setEditingId(item.id);
    setDishName(item.name);
    setDishCategory(item.category);
    setDishDesc(item.description);
    setDishPrice(String(item.price));
    setDishStock(String(item.initialStock));
    setDishImage(item.imageUrl);
    setModalOpen(true);
  };

  const handleSaveDish = () => {
    if (!dishName.trim()) return;
    const price = Math.max(1, Number(dishPrice) || 1);
    const initialStock = Math.max(0, Math.round(Number(dishStock) || 0));
    if (editingId) {
      props.onUpdateMenuItem(editingId, {
        name: dishName.trim(),
        category: dishCategory,
        description: dishDesc.trim(),
        price,
        initialStock,
        imageUrl: dishImage.trim(),
      });
    } else {
      props.onAddMenuItem({
        name: dishName.trim(),
        category: dishCategory,
        description: dishDesc.trim(),
        price,
        initialStock,
        isAvailable: true,
        imageUrl: dishImage.trim(),
      });
    }
    setModalOpen(false);
  };

  const currentMeta = ALL_NAV_ITEMS.find((s) => s.id === section) ?? ALL_NAV_ITEMS[0];
  const initials = adminName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'A';

  const selectSection = (id: AdminSectionId) => {
    setSection(id);
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderSidebarNav = () => (
    <div className="flex flex-col h-full bg-[#13261C] text-white">
      {/* Brand Header */}
      <div className="px-5 h-16 flex items-center gap-3 border-b border-white/10 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-[#1E964F] flex items-center justify-center shrink-0">
          <UtensilsCrossed className="w-4 h-4 text-white" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="font-display text-sm font-bold leading-tight truncate">
            {settings.messName}
          </p>
          <p className="text-[11px] text-[#8FB59F] leading-tight">Admin Console</p>
        </div>
      </div>

      {/* Grouped Navigation */}
      <nav aria-label="Admin Navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#6F9981]">
              {group.title}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectSection(item.id)}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 text-left text-[13px] rounded-lg transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1E964F] text-white font-semibold shadow-sm'
                        : 'text-[#C5DED0] hover:bg-white/8 hover:text-white font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0 opacity-90" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.id === 'notifications' && unreadCount > 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums shrink-0 ${
                          active ? 'bg-white text-[#188043]' : 'bg-[#1E964F] text-white'
                        }`}
                      >
                        {unreadCount}
                      </span>
                    )}
                    {item.id === 'inventory' && stats.lowStock > 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums shrink-0 ${
                          active ? 'bg-white text-[#9A5B13]' : 'bg-[#CEB268]/25 text-[#F0D897]'
                        }`}
                      >
                        {stats.lowStock}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Profile Footer & Logout */}
      <div className="p-3 border-t border-white/10 shrink-0 space-y-2">
        <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg bg-white/5">
          <div className="w-8 h-8 rounded-full bg-[#1E964F] text-white text-xs font-bold flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate">{adminName}</p>
            <p className="text-[10px] text-[#8FB59F] truncate">Administrator</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#F4D6D2] hover:text-white hover:bg-[#B43E32]/25 rounded-lg transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  const totalPipeline = Math.max(1, orders.length);

  return (
    <div className="min-h-screen flex bg-[#F6F9F7]">
      {/* Fixed Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {renderSidebarNav()}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Admin Navigation"
          className="fixed inset-0 z-50 lg:hidden flex bg-[#0A1811]/50 backdrop-blur-[2px]"
        >
          <div className="w-72 max-w-[85vw] h-full shadow-2xl relative flex flex-col">
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setSidebarOpen(false)}
              className="absolute top-3.5 right-3 z-10 w-8 h-8 flex items-center justify-center rounded-lg text-[#C5DED0] hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
            <div className="flex-1 overflow-hidden">{renderSidebarNav()}</div>
          </div>
          <button
            type="button"
            aria-label="Dismiss navigation backdrop"
            className="flex-1 cursor-default"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Right Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sleek Command Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-[#DCE8E0] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open admin navigation"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden w-9 h-9 flex items-center justify-center rounded-lg border border-[#DCE8E0] text-[#188043] hover:bg-[#EBF6EF] cursor-pointer shrink-0"
            >
              <MenuIcon className="w-4 h-4" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg font-bold text-[#1B2720] leading-tight truncate">
                {currentMeta.label}
              </h1>
              <p className="text-[11px] text-[#64756B] leading-tight truncate hidden sm:block">
                {currentMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                props.onSaveSettings({ ...settings, orderingOpen: !settings.orderingOpen })
              }
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                settings.orderingOpen
                  ? 'bg-[#EBF6EF] border-[#C5E0D0] text-[#188043] hover:bg-[#DCEFE3]'
                  : 'bg-[#FBF6EC] border-[#EADBBF] text-[#8E5611] hover:bg-[#F5EAD5]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  settings.orderingOpen ? 'bg-[#1E964F]' : 'bg-[#D69236]'
                }`}
                aria-hidden="true"
              />
              <span>{settings.orderingOpen ? 'Ordering Open' : 'Ordering Paused'}</span>
            </button>

            <button
              type="button"
              aria-label="View notifications"
              onClick={() => selectSection('notifications')}
              className="relative w-9 h-9 flex items-center justify-center rounded-lg border border-[#DCE8E0] bg-white text-[#4A5B51] hover:text-[#188043] hover:border-[#C5E0D0] transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#1E964F] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            {(section === 'dashboard' || section === 'menu') && (
              <button
                type="button"
                onClick={openNewDish}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[36px] text-xs font-semibold text-white bg-[#188043] hover:bg-[#146B38] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Dish</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-8 max-w-[1280px] w-full mx-auto space-y-6">
          {/* Overview Dashboard */}
          {section === 'dashboard' && (
            <div className="space-y-6">
              {/* Executive KPI Row */}
              <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                <div className="card-soft p-5 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-[#64756B]">Confirmed Revenue</p>
                    <p className="font-mono text-2xl font-bold text-[#1B2720] mt-1.5 tabular-nums">
                      {formatCurrency(stats.confirmedRevenue)}
                    </p>
                    <p className="text-[11px] text-[#188043] font-medium mt-1 tabular-nums">
                      Avg {formatCurrency(stats.avgOrder)} / order
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-[#EBF6EF] text-[#188043] flex items-center justify-center shrink-0">
                    <CreditCard className="w-5 h-5" aria-hidden="true" />
                  </div>
                </div>

                <div className="card-soft p-5 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-[#64756B]">Total Orders</p>
                    <p className="font-mono text-2xl font-bold text-[#1B2720] mt-1.5 tabular-nums">
                      {orders.length}
                    </p>
                    <p className="text-[11px] text-[#64756B] mt-1 tabular-nums">
                      {stats.activeOrders} active in queue
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-[#EBF6EF] text-[#188043] flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-5 h-5" aria-hidden="true" />
                  </div>
                </div>

                <div className="card-soft p-5 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-[#64756B]">Meals Sold</p>
                    <p className="font-mono text-2xl font-bold text-[#1B2720] mt-1.5 tabular-nums">
                      {stats.mealsSold}
                    </p>
                    <p className="text-[11px] text-[#64756B] mt-1 tabular-nums">
                      Across {menu.length} menu dishes
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-[#FBF6EC] text-[#9A6F22] flex items-center justify-center shrink-0">
                    <UtensilsCrossed className="w-5 h-5" aria-hidden="true" />
                  </div>
                </div>

                <div className="card-soft p-5 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-[#64756B]">Inventory Health</p>
                    <p
                      className={`font-mono text-2xl font-bold mt-1.5 tabular-nums ${
                        stats.lowStock > 0 ? 'text-[#B46A1A]' : 'text-[#188043]'
                      }`}
                    >
                      {stats.lowStock > 0 ? `${stats.lowStock} Low` : 'Healthy'}
                    </p>
                    <p className="text-[11px] text-[#64756B] mt-1">
                      Threshold ≤ {settings.lowStockThreshold} portions
                    </p>
                  </div>
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      stats.lowStock > 0
                        ? 'bg-[#FBF0DC] text-[#9A5B13]'
                        : 'bg-[#EBF6EF] text-[#188043]'
                    }`}
                  >
                    <Boxes className="w-5 h-5" aria-hidden="true" />
                  </div>
                </div>
              </section>

              {/* Analytics & Attention Row */}
              <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="card-soft p-6 xl:col-span-2 space-y-6">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-base font-semibold text-[#1B2720]">
                        Sales &amp; Order Pipeline
                      </h2>
                      <p className="text-xs text-[#64756B] mt-0.5">
                        M-Pesa revenue distribution across categories and fulfillment stages.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectSection('reports')}
                      className="text-xs font-semibold text-[#188043] hover:underline cursor-pointer shrink-0"
                    >
                      Full report
                    </button>
                  </div>

                  {/* Order Status Distribution */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[#4A5B51]">Order Fulfillment</span>
                      <div className="flex items-center gap-4 text-[11px] text-[#64756B] tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-[#CEB268]" />
                          Preparing ({stats.preparingCount})
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-[#1E964F]" />
                          Ready ({stats.readyCount})
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-[#13261C]" />
                          Picked Up ({stats.pickedUpCount})
                        </span>
                      </div>
                    </div>
                    <div className="h-3 bg-[#EBF6EF] rounded-full overflow-hidden flex">
                      {orders.length > 0 && (
                        <>
                          <div
                            className="bg-[#CEB268] h-full transition-all"
                            style={{ width: `${(stats.preparingCount / totalPipeline) * 100}%` }}
                          />
                          <div
                            className="bg-[#1E964F] h-full transition-all"
                            style={{ width: `${(stats.readyCount / totalPipeline) * 100}%` }}
                          />
                          <div
                            className="bg-[#13261C] h-full transition-all"
                            style={{ width: `${(stats.pickedUpCount / totalPipeline) * 100}%` }}
                          />
                        </>
                      )}
                    </div>
                  </div>

                  {/* Revenue by Category */}
                  <div className="pt-4 border-t border-[#EBF6EF] space-y-3.5">
                    <p className="text-xs font-medium text-[#4A5B51]">Revenue by Category</p>
                    {stats.revenueByCategory.length === 0 ? (
                      <div className="py-6 text-center rounded-lg bg-[#FAFDFB] border border-dashed border-[#D2E4D9]">
                        <p className="text-xs text-[#64756B]">
                          Category revenue bars will populate automatically as orders arrive.
                        </p>
                      </div>
                    ) : (
                      stats.revenueByCategory.map(([cat, rev]) => (
                        <div key={cat} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[#1B2720]">{cat}</span>
                            <span className="font-mono font-semibold text-[#188043] tabular-nums">
                              {formatCurrency(rev)}
                            </span>
                          </div>
                          <div className="h-2 bg-[#EBF6EF] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#1E964F] rounded-full transition-all"
                              style={{ width: `${Math.max(4, (rev / stats.maxCatRev) * 100)}%` }}
                            />
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Operational Focus Card */}
                <div className="card-soft p-6 flex flex-col justify-between space-y-5">
                  <div className="space-y-4">
                    <div>
                      <h2 className="font-display text-base font-semibold text-[#1B2720]">
                        Needs Attention
                      </h2>
                      <p className="text-xs text-[#64756B] mt-0.5">
                        Key items requiring administrative follow-up.
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => selectSection('kitchen')}
                        className="w-full p-3.5 rounded-xl bg-[#FAFDFB] border border-[#E3ECE6] hover:border-[#BFD9C9] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#1B2720]">Kitchen Queue</p>
                          <p className="text-[11px] text-[#64756B] mt-0.5">
                            {stats.activeOrders} active ticket{stats.activeOrders === 1 ? '' : 's'} ·{' '}
                            {settings.kitchenAccepting ? 'Accepting' : 'Paused'}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#188043] shrink-0">Open</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => selectSection('inventory')}
                        className="w-full p-3.5 rounded-xl bg-[#FAFDFB] border border-[#E3ECE6] hover:border-[#BFD9C9] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#1B2720]">Stock Alerts</p>
                          <p className="text-[11px] text-[#64756B] mt-0.5">
                            {stats.lowStock > 0
                              ? `${stats.lowStock} dish${stats.lowStock === 1 ? '' : 'es'} running low`
                              : 'All dishes well stocked'}
                          </p>
                        </div>
                        <span
                          className={`text-xs font-semibold shrink-0 ${
                            stats.lowStock > 0 ? 'text-[#B46A1A]' : 'text-[#188043]'
                          }`}
                        >
                          Review
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => selectSection('notifications')}
                        className="w-full p-3.5 rounded-xl bg-[#FAFDFB] border border-[#E3ECE6] hover:border-[#BFD9C9] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#1B2720]">Unread Alerts</p>
                          <p className="text-[11px] text-[#64756B] mt-0.5">
                            {unreadCount > 0
                              ? `${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}`
                              : 'All notifications read'}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#188043] shrink-0">View</span>
                      </button>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#EBF6EF] flex items-center justify-between text-[11px] text-[#64756B]">
                    <span>M-Pesa Till</span>
                    <span className="font-mono font-semibold text-[#1B2720]">
                      {settings.mpesaPaybillOrTill}
                    </span>
                  </div>
                </div>
              </section>

              {/* Recent Orders Table */}
              <section className="card-soft overflow-hidden">
                <div className="px-6 py-4 border-b border-[#EBF6EF] flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-base font-semibold text-[#1B2720]">
                      Recent Orders
                    </h2>
                    <p className="text-xs text-[#64756B]">Latest customer M-Pesa transactions</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectSection('orders')}
                    className="text-xs font-semibold text-[#188043] hover:underline cursor-pointer"
                  >
                    View all orders
                  </button>
                </div>
                {orders.length === 0 ? (
                  <div className="p-12 text-center space-y-1.5">
                    <ShoppingBag className="w-7 h-7 text-[#8FB59F] mx-auto" aria-hidden="true" />
                    <p className="text-sm font-semibold text-[#1B2720]">No orders yet</p>
                    <p className="text-xs text-[#64756B]">
                      New orders placed from the Customer screen appear here in real time.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-[#F6F9F7] text-[11px] font-semibold uppercase tracking-wide text-[#64756B] border-b border-[#EBF6EF]">
                        <tr>
                          <th className="px-6 py-3">Ticket</th>
                          <th className="px-4 py-3">Customer</th>
                          <th className="px-4 py-3">Items</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Time</th>
                          <th className="px-6 py-3 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EBF6EF]">
                        {orders.slice(0, 6).map((ord) => (
                          <tr key={ord.id} className="hover:bg-[#FAFDFB]">
                            <td className="px-6 py-3.5 font-mono font-semibold text-[#1B2720]">
                              #{ord.ticketNumber}
                            </td>
                            <td className="px-4 py-3.5 text-[#1B2720] font-medium">
                              {ord.customerName}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-[#64756B] max-w-xs truncate">
                              {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                            </td>
                            <td className="px-4 py-3.5">
                              <span className="text-xs font-semibold text-[#188043]">
                                {ord.orderStatus}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-xs text-[#64756B] whitespace-nowrap">
                              {formatTime(ord.createdAt)}
                            </td>
                            <td className="px-6 py-3.5 text-right font-mono font-semibold tabular-nums">
                              {formatCurrency(ord.totalAmount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* 2. Menu and Food Category Management */}
          {section === 'menu' && (
            <div className="space-y-6">
              <section className="card-soft p-6 space-y-4">
                <h2 className="font-display text-base font-semibold text-[#1B2720]">
                  Food Categories ({categories.length})
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newCategoryName.trim()) return;
                    props.onAddCategory(newCategoryName.trim());
                    setNewCategoryName('');
                  }}
                  className="flex flex-wrap gap-3"
                >
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="New category name (e.g. Breakfast)"
                    className="flex-1 min-w-[200px] px-3.5 py-2 text-sm bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg focus:outline-none focus:border-[#1E964F]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-semibold text-white bg-[#188043] hover:bg-[#146B38] rounded-lg cursor-pointer"
                  >
                    Add Category
                  </button>
                </form>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="border border-[#DCE8E0] bg-[#FAFDFB] rounded-lg px-4 py-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1B2720] truncate">{cat.name}</p>
                        <p className="text-[11px] text-[#64756B]">
                          {menu.filter((m) => m.category === cat.name).length} dishes
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => props.onUpdateCategory(cat.id, { isActive: !cat.isActive })}
                          className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer ${
                            cat.isActive
                              ? 'bg-[#EBF6EF] text-[#188043]'
                              : 'bg-[#F0F2F1] text-[#64756B]'
                          }`}
                        >
                          {cat.isActive ? 'Active' : 'Hidden'}
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${cat.name}`}
                          onClick={() => props.onDeleteCategory(cat.id)}
                          className="p-1.5 text-[#B43E32] hover:bg-[#FCF3F2] rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="card-soft overflow-hidden">
                <div className="px-6 py-4 border-b border-[#EBF6EF]">
                  <h2 className="font-display text-base font-semibold text-[#1B2720]">
                    Food Menu ({menu.length})
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-[#F6F9F7] text-xs font-semibold text-[#4A5B51] border-b border-[#EBF6EF]">
                      <tr>
                        <th className="px-6 py-3">Dish</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Price</th>
                        <th className="px-4 py-3">Availability</th>
                        <th className="px-4 py-3">Stock</th>
                        <th className="px-6 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EBF6EF]">
                      {menu.map((item) => {
                        const remaining = Math.max(0, item.initialStock - item.soldCount);
                        return (
                          <tr key={item.id} className="hover:bg-[#FAFDFB]">
                            <td className="px-6 py-3.5 font-medium text-[#1B2720]">{item.name}</td>
                            <td className="px-4 py-3.5 text-[#4A5B51]">{item.category}</td>
                            <td className="px-4 py-3.5 font-mono tabular-nums">
                              {formatCurrency(item.price)}
                            </td>
                            <td className="px-4 py-3.5">
                              <button
                                type="button"
                                onClick={() =>
                                  props.onUpdateMenuItem(item.id, {
                                    isAvailable: !(item.isAvailable ?? true),
                                  })
                                }
                                className={`px-2.5 py-1 text-xs font-semibold rounded cursor-pointer ${
                                  (item.isAvailable ?? true)
                                    ? 'bg-[#EBF6EF] text-[#188043]'
                                    : 'bg-[#FCF3F2] text-[#B43E32]'
                                }`}
                              >
                                {(item.isAvailable ?? true) ? 'Available' : 'Unavailable'}
                              </button>
                            </td>
                            <td className="px-4 py-3.5 font-mono tabular-nums text-[#188043]">
                              {remaining} / {item.initialStock}
                            </td>
                            <td className="px-6 py-3.5 text-right whitespace-nowrap space-x-2">
                              <button
                                type="button"
                                onClick={() => openEditDish(item)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#188043] bg-[#EBF6EF] hover:bg-[#D7ECE0] rounded-md cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => props.onDeleteMenuItem(item.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#B43E32] bg-[#FCF3F2] hover:bg-[#F7E3E0] rounded-md cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Delete</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* 3. Order Management */}
          {section === 'orders' && (
            <div className="card-soft overflow-hidden">
              <div className="px-6 py-4 border-b border-[#EBF6EF] flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(['All', 'Preparing', 'Ready for Pickup', 'Picked Up'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderStatusFilter(st)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                        orderStatusFilter === st
                          ? 'bg-[#188043] text-white'
                          : 'bg-[#EBF6EF] text-[#4A5B51]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search ticket or customer..."
                  className="px-3 py-1.5 text-xs bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg focus:outline-none focus:border-[#1E964F]"
                />
              </div>

              {filteredOrders.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#64756B]">
                  No orders match the current filter.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-[#F6F9F7] text-xs font-semibold text-[#4A5B51] border-b border-[#EBF6EF]">
                      <tr>
                        <th className="px-6 py-3">Ticket</th>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">Items</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-6 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EBF6EF]">
                      {filteredOrders.map((ord) => (
                        <tr key={ord.id} className="hover:bg-[#FAFDFB]">
                          <td className="px-6 py-3 font-mono font-semibold">
                            #{ord.ticketNumber}
                            <p className="text-[11px] font-sans font-normal text-[#64756B]">
                              {formatTime(ord.createdAt)}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-[#4A5B51]">{ord.customerName}</td>
                          <td className="px-4 py-3 text-xs text-[#4A5B51]">
                            {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={ord.orderStatus}
                              onChange={(e) =>
                                props.onUpdateOrderStatus(ord.id, e.target.value as OrderStatus)
                              }
                              className="px-2.5 py-1 text-xs font-medium bg-[#FAFDFB] border border-[#D2E4D9] rounded-md text-[#188043]"
                            >
                              <option value="Preparing">Preparing</option>
                              <option value="Ready for Pickup">Ready for Pickup</option>
                              <option value="Picked Up">Picked Up</option>
                            </select>
                          </td>
                          <td className="px-4 py-3 font-mono font-semibold tabular-nums">
                            {formatCurrency(ord.totalAmount)}
                          </td>
                          <td className="px-6 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => props.onDeleteOrder(ord.id)}
                              className="p-1.5 text-[#B43E32] hover:bg-[#FCF3F2] rounded cursor-pointer"
                              aria-label={`Delete order ${ord.ticketNumber}`}
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 4. Payment Management */}
          {section === 'payments' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="card-soft p-5">
                  <p className="text-xs font-medium text-[#64756B]">Confirmed M-Pesa</p>
                  <p className="font-mono text-2xl font-bold text-[#188043] mt-1 tabular-nums">
                    {formatCurrency(
                      payments
                        .filter((p) => p.status === 'Confirmed')
                        .reduce((s, p) => s + p.amount, 0)
                    )}
                  </p>
                </div>
                <div className="card-soft p-5">
                  <p className="text-xs font-medium text-[#64756B]">Refunded</p>
                  <p className="font-mono text-2xl font-bold text-[#B43E32] mt-1 tabular-nums">
                    {formatCurrency(
                      payments
                        .filter((p) => p.status === 'Refunded')
                        .reduce((s, p) => s + p.amount, 0)
                    )}
                  </p>
                </div>
                <div className="card-soft p-5">
                  <p className="text-xs font-medium text-[#64756B]">Payment Method</p>
                  <p className="font-display text-lg font-bold text-[#1B2720] mt-1">M-Pesa Only</p>
                </div>
              </div>

              <div className="card-soft overflow-hidden">
                <div className="px-6 py-4 border-b border-[#EBF6EF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {(['All', 'Confirmed', 'Refunded'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setPaymentStatusFilter(st)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                          paymentStatusFilter === st
                            ? 'bg-[#188043] text-white'
                            : 'bg-[#EBF6EF] text-[#4A5B51]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <input
                    type="search"
                    value={paymentSearch}
                    onChange={(e) => setPaymentSearch(e.target.value)}
                    placeholder="Search reference or ticket..."
                    className="px-3 py-1.5 text-xs bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg focus:outline-none focus:border-[#1E964F]"
                  />
                </div>

                {filteredPayments.length === 0 ? (
                  <div className="p-10 text-center text-sm text-[#64756B]">
                    No M-Pesa payment records yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-[#F6F9F7] text-xs font-semibold text-[#4A5B51] border-b border-[#EBF6EF]">
                        <tr>
                          <th className="px-6 py-3">Ref</th>
                          <th className="px-4 py-3">Ticket</th>
                          <th className="px-4 py-3">Customer</th>
                          <th className="px-4 py-3">Phone</th>
                          <th className="px-4 py-3">Amount</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-6 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EBF6EF]">
                        {filteredPayments.map((pay) => (
                          <tr key={pay.id} className="hover:bg-[#FAFDFB]">
                            <td className="px-6 py-3 font-mono text-xs font-semibold text-[#1B2720]">
                              {pay.mpesaRef}
                            </td>
                            <td className="px-4 py-3 font-mono">#{pay.ticketNumber}</td>
                            <td className="px-4 py-3 text-[#4A5B51]">{pay.customerName}</td>
                            <td className="px-4 py-3 font-mono text-xs text-[#64756B]">
                              {pay.phoneMasked}
                            </td>
                            <td className="px-4 py-3 font-mono font-semibold tabular-nums">
                              {formatCurrency(pay.amount)}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`text-xs font-semibold ${
                                  pay.status === 'Confirmed'
                                    ? 'text-[#188043]'
                                    : 'text-[#B43E32]'
                                }`}
                              >
                                {pay.status}
                              </span>
                            </td>
                            <td className="px-6 py-3 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  props.onUpdatePaymentStatus(
                                    pay.id,
                                    pay.status === 'Confirmed' ? 'Refunded' : 'Confirmed'
                                  )
                                }
                                className="px-2.5 py-1 text-xs font-semibold text-[#188043] bg-[#EBF6EF] hover:bg-[#D7ECE0] rounded cursor-pointer"
                              >
                                {pay.status === 'Confirmed' ? 'Mark Refunded' : 'Restore'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 5. Kitchen Management */}
          {section === 'kitchen' && (
            <div className="space-y-6">
              <div className="card-soft p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#1B2720]">
                    Kitchen Station Status
                  </h2>
                  <p className="text-xs text-[#64756B]">
                    {activeKitchenOrders.length} active ticket
                    {activeKitchenOrders.length === 1 ? '' : 's'} · Est. prep{' '}
                    {settings.estimatedPrepMinutes} mins
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    props.onSaveSettings({
                      ...settings,
                      kitchenAccepting: !settings.kitchenAccepting,
                    })
                  }
                  className={`px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                    settings.kitchenAccepting
                      ? 'bg-[#188043] text-white'
                      : 'bg-[#FBF0DC] text-[#9A5B13]'
                  }`}
                >
                  {settings.kitchenAccepting ? 'Accepting Orders' : 'Kitchen Paused'}
                </button>
              </div>

              {activeKitchenOrders.length === 0 ? (
                <div className="card-soft p-10 text-center text-sm text-[#64756B]">
                  No active tickets in the kitchen queue right now.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {activeKitchenOrders.map((ord) => (
                    <article key={ord.id} className="card-soft overflow-hidden flex flex-col">
                      <div className="px-5 py-3.5 bg-[#14241C] text-white flex items-center justify-between">
                        <div>
                          <p className="font-mono font-bold">#{ord.ticketNumber}</p>
                          <p className="text-[11px] text-[#9DC5AD]">
                            {ord.customerName} · {formatElapsed(ord.createdAt)}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#B9E2C9]">
                          {ord.orderStatus}
                        </span>
                      </div>
                      <ul className="p-5 flex-1 divide-y divide-[#EBF6EF]">
                        {ord.items.map((item) => (
                          <li key={item.itemId} className="py-2 first:pt-0 last:pb-0">
                            <button
                              type="button"
                              onClick={() => props.onToggleOrderItemReady(ord.id, item.itemId)}
                              className="w-full flex items-center justify-between gap-2 text-left text-sm cursor-pointer"
                            >
                              <span
                                className={
                                  item.ready ? 'line-through text-[#64756B]' : 'text-[#1B2720]'
                                }
                              >
                                <strong className="font-mono text-[#188043] mr-1.5">
                                  {item.quantity}×
                                </strong>
                                {item.name}
                              </span>
                              <span
                                className={`w-5 h-5 rounded flex items-center justify-center border ${
                                  item.ready
                                    ? 'bg-[#188043] border-[#188043] text-white'
                                    : 'border-[#D2E4D9]'
                                }`}
                              >
                                {item.ready && <Check className="w-3 h-3" aria-hidden="true" />}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                      <div className="px-5 pb-4">
                        <button
                          type="button"
                          onClick={() =>
                            props.onUpdateOrderStatus(
                              ord.id,
                              ord.orderStatus === 'Preparing' ? 'Ready for Pickup' : 'Picked Up'
                            )
                          }
                          className="w-full min-h-[38px] text-xs font-semibold text-white bg-[#188043] hover:bg-[#146B38] rounded-lg cursor-pointer"
                        >
                          {ord.orderStatus === 'Preparing'
                            ? 'Mark Ready for Pickup'
                            : 'Mark Picked Up'}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 6. Staff and User Management */}
          {section === 'staff' && (
            <StaffPanel
              staff={staff}
              roles={roles}
              onAddStaff={props.onAddStaff}
              onUpdateStaff={props.onUpdateStaff}
              onDeleteStaff={props.onDeleteStaff}
            />
          )}

          {/* 7. Customer Management */}
          {section === 'customers' && <CustomersPanel orders={orders} />}

          {/* 8. Sales and Revenue Reports */}
          {section === 'reports' && (
            <ReportsPanel menu={menu} orders={orders} payments={payments} />
          )}

          {/* 9. Inventory and Stock Management */}
          {section === 'inventory' && (
            <InventoryPanel
              menu={menu}
              lowStockThreshold={settings.lowStockThreshold}
              onRestock={props.onRestockItem}
              onSetStock={props.onSetItemStock}
              onResetSoldCounts={props.onResetSoldCounts}
            />
          )}

          {/* 10. Notifications */}
          {section === 'notifications' && (
            <NotificationsPanel
              notifications={notifications}
              onMarkRead={props.onMarkNotificationRead}
              onMarkAllRead={props.onMarkAllNotificationsRead}
              onClearAll={props.onClearNotifications}
            />
          )}

          {/* 11. System Settings */}
          {section === 'settings' && (
            <SettingsPanel
              settings={settings}
              onSaveSettings={props.onSaveSettings}
              onResetMenu={props.onResetMenu}
            />
          )}

          {/* 12. User Roles and Permissions */}
          {section === 'roles' && (
            <RolesPanel
              roles={roles}
              onTogglePermission={props.onTogglePermission}
              onAddRole={props.onAddRole}
              onDeleteRole={props.onDeleteRole}
            />
          )}

          {/* 13. Activity Logs */}
          {section === 'logs' && (
            <ActivityLogsPanel logs={activityLogs} onClearLogs={props.onClearLogs} />
          )}
        </main>
      </div>

      {/* Add / Edit Dish Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? 'Edit Dish' : 'Add Dish'}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F2619]/40 backdrop-blur-[2px]"
        >
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 bg-[#1E964F] text-white flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">
                {editingId ? 'Edit Dish' : 'Add New Dish'}
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveDish();
              }}
              className="p-6 space-y-4"
            >
              <div>
                <label htmlFor="dish-name" className="block text-xs font-medium text-[#4A5B51] mb-1">
                  Dish Name
                </label>
                <input
                  id="dish-name"
                  type="text"
                  required
                  value={dishName}
                  onChange={(e) => setDishName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg focus:outline-none focus:border-[#1E964F]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="dish-cat" className="block text-xs font-medium text-[#4A5B51] mb-1">
                    Category
                  </label>
                  <select
                    id="dish-cat"
                    value={dishCategory}
                    onChange={(e) => setDishCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg focus:outline-none focus:border-[#1E964F]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="dish-price" className="block text-xs font-medium text-[#4A5B51] mb-1">
                    Price (KES)
                  </label>
                  <input
                    id="dish-price"
                    type="number"
                    min={1}
                    required
                    value={dishPrice}
                    onChange={(e) => setDishPrice(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg focus:outline-none focus:border-[#1E964F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="dish-stock" className="block text-xs font-medium text-[#4A5B51] mb-1">
                    Daily Stock
                  </label>
                  <input
                    id="dish-stock"
                    type="number"
                    min={0}
                    required
                    value={dishStock}
                    onChange={(e) => setDishStock(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg focus:outline-none focus:border-[#1E964F]"
                  />
                </div>
                <div>
                  <label htmlFor="dish-img" className="block text-xs font-medium text-[#4A5B51] mb-1">
                    Preset Image
                  </label>
                  <select
                    id="dish-img"
                    value={dishImage}
                    onChange={(e) => setDishImage(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg focus:outline-none focus:border-[#1E964F]"
                  >
                    {DISH_IMAGE_PRESETS.map((p) => (
                      <option key={p.url} value={p.url}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="dish-desc" className="block text-xs font-medium text-[#4A5B51] mb-1">
                  Description
                </label>
                <textarea
                  id="dish-desc"
                  rows={2}
                  value={dishDesc}
                  onChange={(e) => setDishDesc(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg focus:outline-none focus:border-[#1E964F]"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 min-h-[42px] text-sm font-medium text-[#1B2720] bg-[#EBF6EF] hover:bg-[#D7ECE0] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[42px] text-sm font-semibold text-white bg-[#188043] hover:bg-[#146B38] rounded-lg cursor-pointer"
                >
                  Save Dish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
