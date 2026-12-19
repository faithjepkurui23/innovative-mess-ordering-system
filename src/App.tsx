import { useCallback, useMemo, useRef, useState } from 'react';
import { Bell, CheckCircle2 } from 'lucide-react';
import { CounterView } from './components/CounterView';
import { CustomerView } from './components/CustomerView';
import { KitchenView } from './components/KitchenView';
import { LoginGate } from './components/LoginGate';
import { TopBar, type StationView } from './components/TopBar';
import { createInitialMenu, createInitialOrders } from './data/seed';
import type {
  ActiveTraySession,
  AuthRole,
  MenuCategory,
  MenuItem,
  Order,
  OrderItem,
  PaymentMethod,
} from './types';
import { playChime } from './utils/format';

export default function App() {
  const [activeView, setActiveView] = useState<StationView>('customer');
  const [menu, setMenu] = useState<MenuItem[]>(() => createInitialMenu());
  const [orders, setOrders] = useState<Order[]>(() => createInitialOrders(createInitialMenu()));
  const [nextTicketNumber, setNextTicketNumber] = useState(106);
  const [tray, setTray] = useState<Record<string, number>>({});
  const [mobileTrayOpen, setMobileTrayOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [signedInRole, setSignedInRole] = useState<AuthRole | null>(null);
  const [readyAlerts, setReadyAlerts] = useState<Order[]>([]);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const isStaffUnlocked = signedInRole === 'staff' || signedInRole === 'admin';
  const isAdminUnlocked = signedInRole === 'admin';

  // Derive live availability from menu stock minus items currently sitting in the tray.
  const menuWithStock = useMemo<MenuItem[]>(
    () =>
      menu.map((item) => {
        const inTray = tray[item.id] || 0;
        const availableStock = Math.max(0, item.initialStock - item.soldCount - inTray);
        return { ...item, availableStock };
      }),
    [menu, tray]
  );

  // Mirror the customer's active tray in the Kitchen Display pre-prep preview.
  const activeTrays = useMemo<ActiveTraySession[]>(() => {
    const items = Object.entries(tray)
      .filter(([, qty]) => qty > 0)
      .map(([itemId, quantity]) => {
        const dish = menu.find((m) => m.id === itemId);
        if (!dish) return null;
        return { itemId: dish.id, name: dish.name, price: dish.price, quantity };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (items.length === 0) return [];
    const totalAmount = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    return [
      {
        sessionId: 'current-diner',
        customerName: 'Current Diner',
        items,
        totalAmount,
        updatedAt: new Date().toISOString(),
      },
    ];
  }, [tray, menu]);

  const handleUpdateTrayItem = useCallback(
    (itemId: string, delta: number) => {
      const dish = menuWithStock.find((m) => m.id === itemId);
      if (!dish) return;
      setTray((prev) => {
        const current = prev[itemId] || 0;
        const maxAdd = delta > 0 ? Math.min(delta, dish.availableStock) : delta;
        const nextQty = Math.max(0, current + maxAdd);
        const next = { ...prev };
        if (nextQty === 0) {
          delete next[itemId];
        } else {
          next[itemId] = nextQty;
        }
        return next;
      });
    },
    [menuWithStock]
  );

  const handleClearTray = useCallback(() => {
    setTray({});
  }, []);

  const handlePlaceOrder = useCallback(
    async (paymentMethod: PaymentMethod, customerName: string): Promise<Order> => {
      const orderItems: OrderItem[] = [];
      let totalAmount = 0;

      for (const [itemId, qty] of Object.entries(tray)) {
        if (qty <= 0) continue;
        const dish = menu.find((m) => m.id === itemId);
        if (!dish) continue;
        totalAmount += dish.price * qty;
        orderItems.push({
          itemId: dish.id,
          name: dish.name,
          quantity: qty,
          unitPrice: dish.price,
          ready: false,
        });
      }

      if (orderItems.length === 0) {
        throw new Error('Cannot place an empty order.');
      }

      const ticketNumber = nextTicketNumber;
      const nowIso = new Date().toISOString();
      const newOrder: Order = {
        id: `ord-${ticketNumber}-${Date.now().toString(36)}`,
        ticketNumber,
        customerName: customerName.trim() || 'Diner',
        items: orderItems,
        totalAmount,
        paymentMethod,
        paymentStatus: 'Confirmed',
        orderStatus: 'Preparing',
        createdAt: nowIso,
        readyAt: null,
        pickedUpAt: null,
      };

      setNextTicketNumber((n) => n + 1);
      setMenu((prev) =>
        prev.map((dish) => {
          const line = orderItems.find((i) => i.itemId === dish.id);
          if (!line) return dish;
          const soldCount = dish.soldCount + line.quantity;
          return {
            ...dish,
            soldCount,
            availableStock: Math.max(0, dish.initialStock - soldCount),
          };
        })
      );
      setOrders((prev) => [newOrder, ...prev]);
      setTray({});

      if (soundEnabledRef.current) {
        playChime('ticket');
      }
      return newOrder;
    },
    [tray, menu, nextTicketNumber]
  );

  const handleToggleItemReady = useCallback(async (orderId: string, itemId: string) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        const items = order.items.map((item) =>
          item.itemId === itemId ? { ...item, ready: !item.ready } : item
        );
        const allReady = items.every((i) => i.ready);
        const updated: Order = {
          ...order,
          items,
          orderStatus:
            allReady && order.orderStatus === 'Preparing'
              ? 'Ready for Pickup'
              : !allReady && order.orderStatus === 'Ready for Pickup'
                ? 'Preparing'
                : order.orderStatus,
          readyAt:
            allReady && order.orderStatus === 'Preparing'
              ? new Date().toISOString()
              : !allReady && order.orderStatus === 'Ready for Pickup'
                ? null
                : order.readyAt,
        };
        if (allReady && order.orderStatus === 'Preparing') {
          setReadyAlerts((alerts) =>
            alerts.some((a) => a.id === updated.id) ? alerts : [updated, ...alerts]
          );
          if (soundEnabledRef.current) playChime('ready');
        }
        return updated;
      })
    );
  }, []);

  const handleMarkOrderReady = useCallback(async (orderId: string) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        const updated: Order = {
          ...order,
          items: order.items.map((item) => ({ ...item, ready: true })),
          orderStatus: 'Ready for Pickup',
          readyAt: order.readyAt || new Date().toISOString(),
        };
        setReadyAlerts((alerts) =>
          alerts.some((a) => a.id === updated.id) ? alerts : [updated, ...alerts]
        );
        if (soundEnabledRef.current) playChime('ready');
        return updated;
      })
    );
  }, []);

  const handleMarkPickedUp = useCallback(async (orderId: string) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? {
              ...order,
              items: order.items.map((item) => ({ ...item, ready: true })),
              orderStatus: 'Picked Up',
              readyAt: order.readyAt || new Date().toISOString(),
              pickedUpAt: new Date().toISOString(),
            }
          : order
      )
    );
    setReadyAlerts((prev) => prev.filter((o) => o.id !== orderId));
  }, []);

  const handleCreateMenuItem = useCallback(
    async (payload: {
      name: string;
      category: MenuCategory;
      price: number;
      initialStock: number;
      description: string;
    }) => {
      const name = payload.name.trim();
      if (!name) throw new Error('Dish name is required.');
      const newItem: MenuItem = {
        id: `dish-${Date.now().toString(36)}`,
        name,
        category: payload.category,
        description: payload.description.trim() || 'Freshly prepared daily in our kitchen.',
        price: Math.max(1, Math.round(payload.price)),
        initialStock: Math.max(0, Math.round(payload.initialStock)),
        soldCount: 0,
        availableStock: Math.max(0, Math.round(payload.initialStock)),
        imageUrl: '/src/assets/images/kenyan_githeri_1794905145815.jpg',
      };
      setMenu((prev) => [...prev, newItem]);
    },
    []
  );

  const handleUpdateMenuItem = useCallback(
    async (
      itemId: string,
      payload: {
        name?: string;
        category?: MenuCategory;
        price?: number;
        initialStock?: number;
      }
    ) => {
      setMenu((prev) =>
        prev.map((dish) => {
          if (dish.id !== itemId) return dish;
          const initialStock =
            payload.initialStock !== undefined
              ? Math.max(dish.soldCount, Math.round(payload.initialStock))
              : dish.initialStock;
          return {
            ...dish,
            name: payload.name?.trim() || dish.name,
            category: payload.category ?? dish.category,
            price: payload.price !== undefined ? Math.max(1, Math.round(payload.price)) : dish.price,
            initialStock,
            availableStock: Math.max(0, initialStock - dish.soldCount),
          };
        })
      );
    },
    []
  );

  const handleDeleteMenuItem = useCallback(async (itemId: string) => {
    setMenu((prev) => prev.filter((dish) => dish.id !== itemId));
    setTray((prev) => {
      if (!(itemId in prev)) return prev;
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
  }, []);

  const dismissReadyAlert = useCallback((orderId: string) => {
    setReadyAlerts((prev) => prev.filter((o) => o.id !== orderId));
  }, []);

  const traySummary = useMemo(() => {
    let count = 0;
    let total = 0;
    for (const [itemId, qty] of Object.entries(tray)) {
      if (qty <= 0) continue;
      const dish = menu.find((m) => m.id === itemId);
      if (!dish) continue;
      count += qty;
      total += dish.price * qty;
    }
    return { count, total };
  }, [tray, menu]);

  const activeKitchenCount = useMemo(
    () => orders.filter((o) => o.orderStatus === 'Preparing').length,
    [orders]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F9F7] text-[#1B2720]">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        trayCount={traySummary.count}
        trayTotal={traySummary.total}
        activeKitchenCount={activeKitchenCount}
        pendingPaymentCount={0}
        kitchenUnlocked={isStaffUnlocked}
        adminUnlocked={isAdminUnlocked}
        onPrimaryAction={() => {
          if (activeView === 'customer') {
            setMobileTrayOpen(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            setActiveView('customer');
          }
        }}
      />

      {activeView !== 'customer' && readyAlerts.length > 0 && (
        <div className="bg-[#EBF6EF] border-b border-[#D2E4D9]">
          <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm text-[#1B2720]">
              <Bell className="w-4 h-4 text-[#1E964F] shrink-0" aria-hidden="true" />
              <span>
                <strong>Ticket #{readyAlerts[0].ticketNumber}</strong> ({readyAlerts[0].customerName})
                is ready for pickup.
              </span>
            </div>
            <button
              type="button"
              onClick={() => dismissReadyAlert(readyAlerts[0].id)}
              className="text-xs font-semibold text-[#1E964F] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeView === 'kitchen' && !isStaffUnlocked ? (
          <LoginGate role="staff" onSignIn={(role) => setSignedInRole(role)} />
        ) : activeView === 'counter' && !isAdminUnlocked ? (
          <LoginGate role="admin" onSignIn={(role) => setSignedInRole(role)} />
        ) : activeView === 'customer' ? (
          <CustomerView
            menu={menuWithStock}
            tray={tray}
            onUpdateTrayItem={handleUpdateTrayItem}
            onClearTray={handleClearTray}
            onPlaceOrder={handlePlaceOrder}
            onMarkPickedUp={handleMarkPickedUp}
            readyAlerts={readyAlerts}
            onDismissReadyAlert={dismissReadyAlert}
            mobileTrayOpen={mobileTrayOpen}
            onCloseMobileTray={() => setMobileTrayOpen(false)}
          />
        ) : activeView === 'kitchen' ? (
          <KitchenView
            orders={orders}
            activeTrays={activeTrays}
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled((v) => !v)}
            onLogout={() => setSignedInRole(null)}
            onToggleItemReady={handleToggleItemReady}
            onMarkOrderReady={handleMarkOrderReady}
            onMarkPickedUp={handleMarkPickedUp}
          />
        ) : (
          <CounterView
            menu={menuWithStock}
            orders={orders}
            onLogout={() => setSignedInRole(null)}
            onCreateMenuItem={handleCreateMenuItem}
            onUpdateMenuItem={handleUpdateMenuItem}
            onDeleteMenuItem={handleDeleteMenuItem}
            onMarkPickedUp={handleMarkPickedUp}
          />
        )}
      </main>

      <footer className="border-t border-[#DCE8E0] bg-[#EEF5F0] mt-14">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#4A5B51]">
          <span>Innovative Mess System · UI/UX Design Prototype</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveView('customer')}
              className="hover:text-[#1E964F] transition-colors cursor-pointer"
            >
              Order Menu
            </button>
            <button
              type="button"
              onClick={() => setActiveView('kitchen')}
              className="hover:text-[#1E964F] transition-colors cursor-pointer"
            >
              Kitchen Display
            </button>
            <button
              type="button"
              onClick={() => setActiveView('counter')}
              className="hover:text-[#1E964F] transition-colors cursor-pointer"
            >
              Admin Dashboard
            </button>
            <span className="inline-flex items-center gap-1.5 text-[#1E964F] font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Service Active</span>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
