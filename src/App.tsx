import { useCallback, useEffect, useMemo, useState, type MouseEvent } from 'react';
import { AdminView } from './components/AdminView';
import { CustomerView } from './components/CustomerView';
import { KitchenView } from './components/KitchenView';
import { LoginGate } from './components/LoginGate';
import { TopBar } from './components/TopBar';
import {
  DEFAULT_ROLES,
  DEFAULT_SETTINGS,
  INITIAL_CATEGORIES,
  INITIAL_MENU_ITEMS,
  INITIAL_STAFF,
} from './data/seed';
import type {
  ActivityLog,
  AppView,
  AuthSession,
  Category,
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
} from './types';
import { playChime } from './utils/format';

const MENU_KEY = 'innovative_mess_menu_v1';
const CATEGORIES_KEY = 'innovative_mess_categories_v1';
const ORDERS_KEY = 'innovative_mess_orders_v1';
const PAYMENTS_KEY = 'innovative_mess_payments_v1';
const STAFF_KEY = 'innovative_mess_staff_v1';
const ROLES_KEY = 'innovative_mess_roles_v1';
const NOTIFS_KEY = 'innovative_mess_notifications_v1';
const LOGS_KEY = 'innovative_mess_logs_v1';
const SETTINGS_KEY = 'innovative_mess_settings_v1';

const KITCHEN_SESSION_KEY = 'innovative_mess_kitchen_session_v1';
const ADMIN_SESSION_KEY = 'innovative_mess_admin_session_v1';

function matchScreenToken(raw: string): AppView | null {
  const token = raw.replace(/^[/#]+|[/#]+$/g, '').split('/')[0]?.toLowerCase() ?? '';
  if (token === 'kitchen' || token === 'staff') return 'kitchen';
  if (token === 'admin' || token === 'dashboard') return 'admin';
  if (token === 'customer' || token === 'menu' || token === 'order') return 'customer';
  return null;
}

function resolveScreenFromLocation(): AppView {
  const fromPath = matchScreenToken(window.location.pathname);
  if (fromPath) return fromPath;
  const fromHash = matchScreenToken(window.location.hash);
  if (fromHash) return fromHash;
  const params = new URLSearchParams(window.location.search);
  const queryToken = params.get('screen') ?? params.get('portal') ?? params.get('view') ?? '';
  const fromQuery = matchScreenToken(queryToken);
  if (fromQuery) return fromQuery;
  return 'customer';
}

function getScreenPath(screen: AppView): string {
  return screen === 'customer' ? '/' : `/${screen}`;
}

function isPlainLeftClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues
  }
}

function loadSession(key: string): AuthSession | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

function saveSession(key: string, value: AuthSession | null): void {
  try {
    if (value) sessionStorage.setItem(key, JSON.stringify(value));
    else sessionStorage.removeItem(key);
  } catch {
    // Ignore storage issues
  }
}

function maskPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return 'Not provided';
  if (digits.length < 4) return '••••';
  return `${digits.slice(0, 2)}•• ••• ${digits.slice(-3)}`;
}

function generateMpesaRef(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const arr = new Uint8Array(8);
  crypto.getRandomValues(arr);
  return 'MP' + Array.from(arr, (b) => chars[b % chars.length]).join('');
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>(() => resolveScreenFromLocation());

  const [menu, setMenu] = useState<MenuItem[]>(() =>
    loadJson<MenuItem[]>(MENU_KEY, INITIAL_MENU_ITEMS).map((m) => ({
      ...m,
      isAvailable: m.isAvailable ?? true,
    }))
  );
  const [categories, setCategories] = useState<Category[]>(() =>
    loadJson<Category[]>(CATEGORIES_KEY, INITIAL_CATEGORIES)
  );
  const [orders, setOrders] = useState<Order[]>(() =>
    loadJson<Order[]>(ORDERS_KEY, []).map((o) => ({
      ...o,
      paymentStatus: o.paymentStatus ?? 'Confirmed',
    }))
  );
  const [payments, setPayments] = useState<PaymentRecord[]>(() =>
    loadJson<PaymentRecord[]>(PAYMENTS_KEY, [])
  );
  const [staff, setStaff] = useState<StaffUser[]>(() =>
    loadJson<StaffUser[]>(STAFF_KEY, INITIAL_STAFF)
  );
  const [roles, setRoles] = useState<RoleDefinition[]>(() =>
    loadJson<RoleDefinition[]>(ROLES_KEY, DEFAULT_ROLES)
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    loadJson<NotificationItem[]>(NOTIFS_KEY, [])
  );
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>(() =>
    loadJson<ActivityLog[]>(LOGS_KEY, [])
  );
  const [settings, setSettings] = useState<SystemSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadJson<Partial<SystemSettings>>(SETTINGS_KEY, {}),
  }));

  const [tray, setTray] = useState<Record<string, number>>({});
  const [mobileTrayOpen, setMobileTrayOpen] = useState(false);

  const [kitchenSession, setKitchenSession] = useState<AuthSession | null>(() =>
    loadSession(KITCHEN_SESSION_KEY)
  );
  const [adminSession, setAdminSession] = useState<AuthSession | null>(() =>
    loadSession(ADMIN_SESSION_KEY)
  );

  // Normalize initial hash/query/trailing-slash URLs to clean canonical routes
  useEffect(() => {
    const screen = resolveScreenFromLocation();
    const canonical = getScreenPath(screen);
    if (
      window.location.pathname !== canonical ||
      window.location.hash !== '' ||
      window.location.search !== ''
    ) {
      window.history.replaceState({ screen }, '', canonical);
    }
    setActiveView(screen);
  }, []);

  useEffect(() => {
    const syncFromLocation = () => {
      setActiveView(resolveScreenFromLocation());
      setMobileTrayOpen(false);
    };
    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('hashchange', syncFromLocation);
    return () => {
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener('hashchange', syncFromLocation);
    };
  }, []);

  useEffect(() => {
    const titles: Record<AppView, string> = {
      customer: `${settings.messName} — Order Menu`,
      kitchen: `${settings.messName} — Kitchen Display`,
      admin: `${settings.messName} — Admin Console`,
    };
    document.title = titles[activeView];
  }, [activeView, settings.messName]);

  // Real-time cross-tab synchronization across /, /kitchen, and /admin
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (!e.newValue) return;
      try {
        switch (e.key) {
          case MENU_KEY:
            setMenu(JSON.parse(e.newValue) as MenuItem[]);
            break;
          case CATEGORIES_KEY:
            setCategories(JSON.parse(e.newValue) as Category[]);
            break;
          case ORDERS_KEY:
            setOrders(JSON.parse(e.newValue) as Order[]);
            break;
          case PAYMENTS_KEY:
            setPayments(JSON.parse(e.newValue) as PaymentRecord[]);
            break;
          case STAFF_KEY:
            setStaff(JSON.parse(e.newValue) as StaffUser[]);
            break;
          case ROLES_KEY:
            setRoles(JSON.parse(e.newValue) as RoleDefinition[]);
            break;
          case NOTIFS_KEY:
            setNotifications(JSON.parse(e.newValue) as NotificationItem[]);
            break;
          case LOGS_KEY:
            setActivityLogs(JSON.parse(e.newValue) as ActivityLog[]);
            break;
          case SETTINGS_KEY:
            setSettings({ ...DEFAULT_SETTINGS, ...(JSON.parse(e.newValue) as Partial<SystemSettings>) });
            break;
        }
      } catch {
        // Ignore malformed cross-tab data
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  useEffect(() => saveJson(MENU_KEY, menu), [menu]);
  useEffect(() => saveJson(CATEGORIES_KEY, categories), [categories]);
  useEffect(() => saveJson(ORDERS_KEY, orders), [orders]);
  useEffect(() => saveJson(PAYMENTS_KEY, payments), [payments]);
  useEffect(() => saveJson(STAFF_KEY, staff), [staff]);
  useEffect(() => saveJson(ROLES_KEY, roles), [roles]);
  useEffect(() => saveJson(NOTIFS_KEY, notifications), [notifications]);
  useEffect(() => saveJson(LOGS_KEY, activityLogs), [activityLogs]);
  useEffect(() => saveJson(SETTINGS_KEY, settings), [settings]);

  useEffect(() => saveSession(KITCHEN_SESSION_KEY, kitchenSession), [kitchenSession]);
  useEffect(() => saveSession(ADMIN_SESSION_KEY, adminSession), [adminSession]);

  const navigateToScreen = useCallback((screen: AppView) => {
    const targetPath = getScreenPath(screen);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ screen }, '', targetPath);
    }
    setActiveView(screen);
    setMobileTrayOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const addLog = useCallback((area: ActivityLog['area'], action: string, actorOverride?: string) => {
    const actor =
      actorOverride ??
      (activeView === 'admin'
        ? adminSession?.name ?? 'Admin'
        : activeView === 'kitchen'
          ? kitchenSession?.name ?? 'Kitchen Staff'
          : 'Customer');
    const entry: ActivityLog = {
      id: `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      actor,
      area,
      action,
      createdAt: new Date().toISOString(),
    };
    setActivityLogs((prev) => [entry, ...prev].slice(0, 200));
  }, [activeView, adminSession?.name, kitchenSession?.name]);

  const addNotification = useCallback(
    (title: string, message: string, kind: NotificationItem['kind']) => {
      const note: NotificationItem = {
        id: `ntf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        message,
        kind,
        createdAt: new Date().toISOString(),
        read: false,
      };
      setNotifications((prev) => [note, ...prev].slice(0, 100));
    },
    []
  );

  const { trayCount, trayTotal } = useMemo(() => {
    let count = 0;
    let total = 0;
    Object.entries(tray).forEach(([id, qty]) => {
      if (qty <= 0) return;
      const dish = menu.find((m) => m.id === id);
      if (!dish) return;
      count += qty;
      total += dish.price * qty;
    });
    return { trayCount: count, trayTotal: total };
  }, [tray, menu]);

  const handleUpdateTray = (itemId: string, delta: number) => {
    const dish = menu.find((m) => m.id === itemId);
    if (!dish) return;
    setTray((prev) => {
      const current = prev[itemId] || 0;
      const remaining = Math.max(0, dish.initialStock - dish.soldCount - current);
      const nextDelta = delta > 0 ? Math.min(delta, remaining) : delta;
      const nextQty = Math.max(0, current + nextDelta);
      const next = { ...prev };
      if (nextQty === 0) delete next[itemId];
      else next[itemId] = nextQty;
      return next;
    });
  };

  const handlePlaceOrder = (customerName: string, phoneNumber: string): Order => {
    const now = new Date().toISOString();
    const items = Object.entries(tray)
      .filter(([, qty]) => qty > 0)
      .map(([itemId, qty]) => {
        const dish = menu.find((m) => m.id === itemId)!;
        return {
          itemId: dish.id,
          name: dish.name,
          quantity: qty,
          unitPrice: dish.price,
          ready: false,
        };
      });

    const totalAmount = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const nextTicket =
      orders.length > 0 ? Math.max(...orders.map((o) => o.ticketNumber)) + 1 : 101;
    const cleanName = customerName.trim() || 'Diner';
    const phoneMasked = maskPhone(phoneNumber);
    const orderId = `ord-${Date.now().toString(36)}`;

    const newOrder: Order = {
      id: orderId,
      ticketNumber: nextTicket,
      customerName: cleanName,
      phoneMasked,
      items,
      totalAmount,
      paymentMethod: 'M-Pesa',
      paymentStatus: 'Confirmed',
      orderStatus: 'Preparing',
      createdAt: now,
      readyAt: null,
      pickedUpAt: null,
    };

    const payment: PaymentRecord = {
      id: `pay-${orderId.slice(4)}`,
      orderId,
      ticketNumber: nextTicket,
      customerName: cleanName,
      phoneMasked,
      mpesaRef: generateMpesaRef(),
      amount: totalAmount,
      method: 'M-Pesa',
      status: 'Confirmed',
      createdAt: now,
    };

    setMenu((prev) =>
      prev.map((dish) => {
        const orderedQty = tray[dish.id] || 0;
        if (orderedQty === 0) return dish;
        const soldCount = dish.soldCount + orderedQty;
        const availableStock = Math.max(0, dish.initialStock - soldCount);
        if (availableStock <= settings.lowStockThreshold && dish.availableStock > settings.lowStockThreshold) {
          addNotification(
            `Low Stock: ${dish.name}`,
            `Only ${availableStock} portions remaining.`,
            'stock'
          );
        }
        return { ...dish, soldCount, availableStock };
      })
    );

    setOrders((prev) => [newOrder, ...prev]);
    setPayments((prev) => [payment, ...prev]);
    setTray({});
    addNotification(
      `New Order #${nextTicket}`,
      `${cleanName} paid KES ${totalAmount.toLocaleString('en-KE')} via M-Pesa.`,
      'order'
    );
    addLog('Orders', `Placed order #${nextTicket} (KES ${totalAmount})`, cleanName);
    playChime('ticket');
    return newOrder;
  };

  const handleToggleItemReady = (orderId: string, itemId: string) => {
    setOrders((prev) =>
      prev.map((ord) => {
        if (ord.id !== orderId) return ord;
        return {
          ...ord,
          items: ord.items.map((item) =>
            item.itemId === itemId ? { ...item, ready: !item.ready } : item
          ),
        };
      })
    );
  };

  const handleUpdateOrderStatus = (orderId: string, nextStatus: OrderStatus) => {
    const target = orders.find((o) => o.id === orderId);
    setOrders((prev) =>
      prev.map((ord) => {
        if (ord.id !== orderId) return ord;
        const now = new Date().toISOString();
        return {
          ...ord,
          orderStatus: nextStatus,
          items:
            nextStatus === 'Ready for Pickup' || nextStatus === 'Picked Up'
              ? ord.items.map((i) => ({ ...i, ready: true }))
              : ord.items,
          readyAt: nextStatus === 'Ready for Pickup' ? ord.readyAt ?? now : ord.readyAt,
          pickedUpAt: nextStatus === 'Picked Up' ? now : ord.pickedUpAt,
        };
      })
    );
    if (target) {
      addLog('Kitchen', `Marked order #${target.ticketNumber} as ${nextStatus}`);
      if (nextStatus === 'Ready for Pickup') {
        addNotification(
          `Order #${target.ticketNumber} Ready`,
          `Ready for pickup by ${target.customerName}.`,
          'order'
        );
        playChime('ready');
      }
    }
  };

  const handleDeleteOrder = (orderId: string) => {
    const target = orders.find((o) => o.id === orderId);
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    if (target) addLog('Orders', `Deleted order #${target.ticketNumber}`);
  };

  const handleUpdatePaymentStatus = (paymentId: string, status: PaymentStatus) => {
    const target = payments.find((p) => p.id === paymentId);
    setPayments((prev) => prev.map((p) => (p.id === paymentId ? { ...p, status } : p)));
    if (target) {
      setOrders((prev) =>
        prev.map((o) => (o.id === target.orderId ? { ...o, paymentStatus: status } : o))
      );
      addNotification(
        `Payment ${status}`,
        `Ticket #${target.ticketNumber} (${target.mpesaRef}) marked ${status}.`,
        'payment'
      );
      addLog('Payments', `Updated payment ${target.mpesaRef} to ${status}`);
    }
  };

  const handleAddMenuItem = (item: Omit<MenuItem, 'id' | 'soldCount' | 'availableStock'>) => {
    const newItem: MenuItem = {
      ...item,
      id: `dish-${Date.now().toString(36)}`,
      soldCount: 0,
      availableStock: item.initialStock,
    };
    setMenu((prev) => [...prev, newItem]);
    addLog('Menu', `Added dish "${item.name}" (${item.category})`);
  };

  const handleUpdateMenuItem = (
    itemId: string,
    updates: Partial<
      Pick<MenuItem, 'name' | 'category' | 'description' | 'price' | 'initialStock' | 'isAvailable' | 'imageUrl'>
    >
  ) => {
    const existing = menu.find((m) => m.id === itemId);
    setMenu((prev) =>
      prev.map((dish) => {
        if (dish.id !== itemId) return dish;
        const initialStock = updates.initialStock ?? dish.initialStock;
        return {
          ...dish,
          ...updates,
          initialStock,
          availableStock: Math.max(0, initialStock - dish.soldCount),
        };
      })
    );
    if (existing) addLog('Menu', `Updated dish "${existing.name}"`);
  };

  const handleDeleteMenuItem = (itemId: string) => {
    const existing = menu.find((m) => m.id === itemId);
    setMenu((prev) => prev.filter((dish) => dish.id !== itemId));
    setTray((prev) => {
      if (!(itemId in prev)) return prev;
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
    if (existing) addLog('Menu', `Deleted dish "${existing.name}"`);
  };

  const handleAddCategory = (name: string) => {
    if (categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) return;
    const cat: Category = {
      id: `cat-${Date.now().toString(36)}`,
      name,
      sortOrder: categories.length + 1,
      isActive: true,
    };
    setCategories((prev) => [...prev, cat]);
    addLog('Menu', `Added category "${name}"`);
  };

  const handleUpdateCategory = (id: string, updates: Partial<Pick<Category, 'name' | 'isActive'>>) => {
    const existing = categories.find((c) => c.id === id);
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
    if (existing) addLog('Menu', `Updated category "${existing.name}"`);
  };

  const handleDeleteCategory = (id: string) => {
    const existing = categories.find((c) => c.id === id);
    setCategories((prev) => prev.filter((c) => c.id !== id));
    if (existing) addLog('Menu', `Deleted category "${existing.name}"`);
  };

  const handleRestockItem = (itemId: string, addQty: number) => {
    const existing = menu.find((m) => m.id === itemId);
    setMenu((prev) =>
      prev.map((dish) => {
        if (dish.id !== itemId) return dish;
        const initialStock = dish.initialStock + addQty;
        return {
          ...dish,
          initialStock,
          availableStock: Math.max(0, initialStock - dish.soldCount),
        };
      })
    );
    if (existing) addLog('Inventory', `Restocked "${existing.name}" (+${addQty})`);
  };

  const handleSetItemStock = (itemId: string, initialStock: number) => {
    setMenu((prev) =>
      prev.map((dish) => {
        if (dish.id !== itemId) return dish;
        return {
          ...dish,
          initialStock,
          availableStock: Math.max(0, initialStock - dish.soldCount),
        };
      })
    );
  };

  const handleResetSoldCounts = () => {
    setMenu((prev) =>
      prev.map((dish) => ({
        ...dish,
        soldCount: 0,
        availableStock: dish.initialStock,
      }))
    );
    addLog('Inventory', 'Reset daily sold counts for all dishes');
  };

  const handleResetMenu = () => {
    setMenu(INITIAL_MENU_ITEMS);
    setCategories(INITIAL_CATEGORIES);
    setTray({});
    addLog('Menu', 'Reset menu and categories to starter defaults');
  };

  const handleAddStaff = (user: Omit<StaffUser, 'id' | 'addedAt'>) => {
    const newUser: StaffUser = {
      ...user,
      id: `staff-${Date.now().toString(36)}`,
      addedAt: new Date().toISOString(),
    };
    setStaff((prev) => [...prev, newUser]);
    addLog('Staff', `Added user "${user.name}" (${user.email})`);
  };

  const handleUpdateStaff = (
    id: string,
    updates: Partial<Pick<StaffUser, 'name' | 'email' | 'roleId' | 'active'>>
  ) => {
    const target = staff.find((s) => s.id === id);
    setStaff((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)));
    if (target) addLog('Staff', `Updated user "${target.name}"`);
  };

  const handleDeleteStaff = (id: string) => {
    const target = staff.find((s) => s.id === id);
    setStaff((prev) => prev.filter((s) => s.id !== id));
    if (target) addLog('Staff', `Removed user "${target.name}"`);
  };

  const handleTogglePermission = (roleId: string, permKey: keyof PermissionSet) => {
    const target = roles.find((r) => r.id === roleId);
    setRoles((prev) =>
      prev.map((r) =>
        r.id === roleId
          ? { ...r, permissions: { ...r.permissions, [permKey]: !r.permissions[permKey] } }
          : r
      )
    );
    if (target) addLog('Roles', `Toggled ${permKey} for role "${target.name}"`);
  };

  const handleAddRole = (name: string, description: string) => {
    const newRole: RoleDefinition = {
      id: `role-${Date.now().toString(36)}`,
      name,
      description: description || 'Custom dining hall role.',
      permissions: {
        manageMenu: false,
        manageInventory: false,
        manageOrders: false,
        manageKitchen: false,
        managePayments: false,
        manageStaff: false,
        manageSettings: false,
        viewReports: false,
        viewLogs: false,
      },
    };
    setRoles((prev) => [...prev, newRole]);
    addLog('Roles', `Created role "${name}"`);
  };

  const handleDeleteRole = (roleId: string) => {
    const target = roles.find((r) => r.id === roleId);
    setRoles((prev) => prev.filter((r) => r.id !== roleId));
    if (target) addLog('Roles', `Deleted role "${target.name}"`);
  };

  const handleSaveSettings = (next: SystemSettings) => {
    setSettings(next);
    addLog('Settings', 'Updated system settings');
    addNotification('Settings Updated', 'System configuration changes are now live.', 'system');
  };

  const activeSession =
    activeView === 'kitchen' ? kitchenSession : activeView === 'admin' ? adminSession : null;

  const handleSignOut = () => {
    if (activeView === 'kitchen' && kitchenSession) {
      addLog('Auth', 'Signed out of Kitchen Display', kitchenSession.name);
      setKitchenSession(null);
    } else if (activeView === 'admin' && adminSession) {
      addLog('Auth', 'Signed out of Admin Console', adminSession.name);
      setAdminSession(null);
    }
  };

  const screenLabel: Record<AppView, string> = {
    customer: `${settings.messName} · Customer Screen · M-Pesa Payments Only`,
    kitchen: `${settings.messName} · Kitchen Display Screen`,
    admin: `${settings.messName} · Admin Console Screen`,
  };

  const isFullAdminConsole = activeView === 'admin' && Boolean(adminSession);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F9F7] text-[#1B2720]">
      {!isFullAdminConsole && (
        <TopBar
          activeView={activeView}
          trayCount={trayCount}
          trayTotal={trayTotal}
          onOpenTray={() => setMobileTrayOpen(true)}
          session={activeSession}
          onSignOut={handleSignOut}
        />
      )}

      <div className="flex-1">
        {activeView === 'customer' && (
          <CustomerView
            menu={menu}
            categories={categories}
            settings={settings}
            tray={tray}
            mobileTrayOpen={mobileTrayOpen}
            onCloseMobileTray={() => setMobileTrayOpen(false)}
            onUpdateTray={handleUpdateTray}
            onClearTray={() => setTray({})}
            onPlaceOrder={handlePlaceOrder}
            recentOrders={orders}
          />
        )}

        {activeView === 'kitchen' &&
          (kitchenSession ? (
            <KitchenView
              orders={orders}
              onToggleItemReady={handleToggleItemReady}
              onUpdateStatus={handleUpdateOrderStatus}
            />
          ) : (
            <LoginGate
              role="staff"
              onSignIn={(name) => {
                setKitchenSession({
                  role: 'staff',
                  name,
                  signedInAt: new Date().toISOString(),
                });
                addLog('Auth', 'Signed into Kitchen Display', name);
              }}
              onCancel={() => navigateToScreen('customer')}
            />
          ))}

        {activeView === 'admin' &&
          (adminSession ? (
            <AdminView
              adminName={adminSession.name}
              menu={menu}
              categories={categories}
              orders={orders}
              payments={payments}
              staff={staff}
              roles={roles}
              notifications={notifications}
              activityLogs={activityLogs}
              settings={settings}
              onLogout={handleSignOut}
              onAddMenuItem={handleAddMenuItem}
              onUpdateMenuItem={handleUpdateMenuItem}
              onDeleteMenuItem={handleDeleteMenuItem}
              onAddCategory={handleAddCategory}
              onUpdateCategory={handleUpdateCategory}
              onDeleteCategory={handleDeleteCategory}
              onResetMenu={handleResetMenu}
              onToggleOrderItemReady={handleToggleItemReady}
              onUpdateOrderStatus={handleUpdateOrderStatus}
              onDeleteOrder={handleDeleteOrder}
              onUpdatePaymentStatus={handleUpdatePaymentStatus}
              onRestockItem={handleRestockItem}
              onSetItemStock={handleSetItemStock}
              onResetSoldCounts={handleResetSoldCounts}
              onAddStaff={handleAddStaff}
              onUpdateStaff={handleUpdateStaff}
              onDeleteStaff={handleDeleteStaff}
              onTogglePermission={handleTogglePermission}
              onAddRole={handleAddRole}
              onDeleteRole={handleDeleteRole}
              onMarkNotificationRead={(id) =>
                setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
              }
              onMarkAllNotificationsRead={() =>
                setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
              }
              onClearNotifications={() => setNotifications([])}
              onClearLogs={() => setActivityLogs([])}
              onSaveSettings={handleSaveSettings}
            />
          ) : (
            <LoginGate
              role="admin"
              onSignIn={(name) => {
                setAdminSession({
                  role: 'admin',
                  name,
                  signedInAt: new Date().toISOString(),
                });
                addLog('Auth', 'Signed into Admin Console', name);
              }}
              onCancel={() => navigateToScreen('customer')}
            />
          ))}
      </div>

      <footer className="border-t border-[#DCE8E0] bg-[#EEF5F0] mt-12">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-4 text-xs text-[#4A5B51] flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>{screenLabel[activeView]}</span>
          <div className="flex items-center gap-4">
            {activeView !== 'customer' && (
              <a
                href="/"
                onClick={(e) => {
                  if (isPlainLeftClick(e)) {
                    e.preventDefault();
                    navigateToScreen('customer');
                  }
                }}
                className="hover:text-[#1E964F] transition-colors"
              >
                Customer Screen
              </a>
            )}
            {activeView !== 'kitchen' && (
              <a
                href="/kitchen"
                onClick={(e) => {
                  if (isPlainLeftClick(e)) {
                    e.preventDefault();
                    navigateToScreen('kitchen');
                  }
                }}
                className="hover:text-[#1E964F] transition-colors"
              >
                Kitchen Screen
              </a>
            )}
            {activeView !== 'admin' && (
              <a
                href="/admin"
                onClick={(e) => {
                  if (isPlainLeftClick(e)) {
                    e.preventDefault();
                    navigateToScreen('admin');
                  }
                }}
                className="hover:text-[#1E964F] transition-colors"
              >
                Admin Screen
              </a>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
