import { useEffect, useState } from 'react';
import { Check, CheckCircle2, ChefHat, Clock, LogOut, Volume2, VolumeX } from 'lucide-react';
import type { ActiveTraySession, Order } from '../types';
import { formatCurrency, formatElapsed, formatTime } from '../utils/format';

interface KitchenViewProps {
  orders: Order[];
  activeTrays: ActiveTraySession[];
  soundEnabled: boolean;
  onToggleSound: () => void;
  onLogout: () => void;
  onToggleItemReady: (orderId: string, itemId: string) => Promise<void>;
  onMarkOrderReady: (orderId: string) => Promise<void>;
  onMarkPickedUp: (orderId: string) => Promise<void>;
}

export function KitchenView({
  orders,
  activeTrays,
  soundEnabled,
  onToggleSound,
  onLogout,
  onToggleItemReady,
  onMarkOrderReady,
  onMarkPickedUp,
}: KitchenViewProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  const preparingOrders = orders
    .filter((o) => o.orderStatus === 'Preparing')
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  const readyOrders = orders
    .filter((o) => o.orderStatus === 'Ready for Pickup')
    .sort((a, b) => new Date(b.readyAt || b.createdAt).getTime() - new Date(a.readyAt || a.createdAt).getTime());

  const handleToggleItem = async (orderId: string, itemId: string) => {
    setBusyOrderId(orderId);
    try {
      await onToggleItemReady(orderId, itemId);
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleMarkOrderReady = async (orderId: string) => {
    setBusyOrderId(orderId);
    try {
      await onMarkOrderReady(orderId);
    } finally {
      setBusyOrderId(null);
    }
  };

  return (
    <div>
      {/* Calm Dark Forest Hero Banner */}
      <section className="bg-[#1E964F] text-white">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10 sm:py-12 text-center">
          <div className="text-xs font-medium text-[#D5F0DF] flex items-center justify-center gap-2">
            <span>Innovative Mess</span>
            <span aria-hidden="true">/</span>
            <span>Kitchen Display</span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight mt-2 text-balance">
            Kitchen Display System
          </h1>
          <p className="text-sm text-[#D7ECE0] mt-2 max-w-xl mx-auto">
            Live tray previews and rapid order preparation
          </p>
        </div>
      </section>

      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-9 space-y-9">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="grid grid-cols-3 gap-4 flex-1">
            <div className="card-soft p-5">
              <p className="text-xs font-medium text-[#64756B]">Orders Preparing</p>
              <p className="font-mono text-2xl font-semibold text-[#1B2720] mt-1.5 tabular-nums">
                {preparingOrders.length}
              </p>
            </div>
            <div className="card-soft p-5">
              <p className="text-xs font-medium text-[#64756B]">Selecting Live</p>
              <p className="font-mono text-2xl font-semibold text-[#B46A1A] mt-1.5 tabular-nums">
                {activeTrays.length}
              </p>
            </div>
            <div className="card-soft p-5">
              <p className="text-xs font-medium text-[#64756B]">Ready for Pickup</p>
              <p className="font-mono text-2xl font-semibold text-[#1E964F] mt-1.5 tabular-nums">
                {readyOrders.length}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={onToggleSound}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[42px] text-sm font-medium bg-white hover:bg-[#EBF6EF] text-[#1B2720] rounded-lg shadow-[0_1px_2px_rgba(20,74,42,0.06)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#1E964F]" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#64756B]" aria-hidden="true" />
              )}
              <span>{soundEnabled ? 'Chime On' : 'Muted'}</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] text-sm font-medium bg-[#EBF6EF] hover:bg-[#D7ECE0] text-[#1E964F] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Live Incoming Trays */}
        <section>
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3.5">
            <h2 className="font-display text-lg font-semibold text-[#1B2720]">
              Live Customer Trays (Pre-Prep)
            </h2>
            <span className="text-xs text-[#64756B]">
              Updates immediately as customers select dishes
            </span>
          </div>

          {activeTrays.length === 0 ? (
            <div className="bg-[#EEF5F0] border border-[#DCE8E0] rounded-xl p-5 text-sm text-[#4A5B51]">
              No customers are currently selecting dishes. Selections appear here live for rapid pre-prep.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {activeTrays.map((tray) => (
                <div
                  key={tray.sessionId}
                  className="bg-[#FBF6EC] border border-[#EADBBF] rounded-xl p-4"
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="text-sm font-semibold text-[#1B2720]">
                      {tray.customerName}
                    </span>
                    <span className="text-xs font-medium text-[#9A5812] tabular-nums">
                      Selecting · {formatCurrency(tray.totalAmount)}
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-sm text-[#1B2720]">
                    {tray.items.map((item) => (
                      <li key={item.itemId} className="flex items-center justify-between">
                        <span>
                          <span className="font-mono font-semibold tabular-nums mr-1.5">
                            {item.quantity}×
                          </span>
                          {item.name}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Active Kitchen Tickets */}
        <section>
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3.5">
            <h2 className="font-display text-lg font-semibold text-[#1B2720]">
              Confirmed Tickets in Preparation
            </h2>
            <span className="text-xs text-[#64756B]">Oldest tickets shown first</span>
          </div>

          {preparingOrders.length === 0 ? (
            <div className="card-soft p-12 text-center">
              <ChefHat className="w-8 h-8 text-[#58A878] mx-auto mb-2.5" aria-hidden="true" />
              <p className="text-sm font-semibold text-[#1B2720]">Kitchen queue is clear</p>
              <p className="text-xs text-[#64756B] mt-1">
                Confirmed orders from the Order Menu appear here in real time.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {preparingOrders.map((order) => {
                const readyCount = order.items.filter((i) => i.ready).length;
                const isBusy = busyOrderId === order.id;

                return (
                  <article
                    key={order.id}
                    className="card-soft flex flex-col overflow-hidden"
                  >
                    <div className="px-4 py-3.5 bg-[#1E964F] text-white flex items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-base font-semibold tabular-nums">
                            Ticket #{order.ticketNumber}
                          </span>
                          <span className="text-[#A8DFBE]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-sm font-medium">{order.customerName}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-[#D5F0DF] mt-0.5 tabular-nums">
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          <span>{formatElapsed(order.createdAt, nowMs)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatTime(order.createdAt)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{order.paymentStatus}</span>
                        </div>
                      </div>

                      <span className="font-mono text-xs font-semibold tabular-nums text-[#D7ECE0]">
                        {readyCount}/{order.items.length}
                      </span>
                    </div>

                    <div className="p-4 flex-1 space-y-2">
                      {order.items.map((item) => (
                        <button
                          key={item.itemId}
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleItem(order.id, item.itemId)}
                          className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-lg border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                            item.ready
                              ? 'bg-[#EBF6EF] border-[#BADAC7] text-[#1B2720]'
                              : 'bg-[#FAFDFB] border-[#DCE8E0] hover:bg-[#EBF6EF]/60 text-[#1B2720]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="font-mono text-sm font-semibold tabular-nums shrink-0 text-[#1E964F]">
                              {item.quantity}×
                            </span>
                            <span
                              className={`text-sm font-medium ${
                                item.ready ? 'line-through text-[#64756B]' : 'text-[#1B2720]'
                              }`}
                            >
                              {item.name}
                            </span>
                          </div>

                          <span
                            className={`inline-flex items-center gap-1 text-xs font-medium shrink-0 ${
                              item.ready ? 'text-[#1E964F]' : 'text-[#4A5B51]'
                            }`}
                          >
                            {item.ready ? (
                              <>
                                <Check className="w-4 h-4" aria-hidden="true" />
                                <span>Ready</span>
                              </>
                            ) : (
                              <span>Tap Ready</span>
                            )}
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="p-4 pt-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleMarkOrderReady(order.id)}
                        className="w-full min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white bg-[#1E964F] hover:bg-[#146B38] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                      >
                        Mark Ready for Service
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Ready for Pickup Queue */}
        {readyOrders.length > 0 && (
          <section>
            <h2 className="font-display text-lg font-semibold text-[#1B2720] mb-3.5">
              Ready at Serving Counter
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {readyOrders.map((order) => (
                <div
                  key={order.id}
                  className="card-soft p-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#1E964F] shrink-0" aria-hidden="true" />
                      <span className="font-mono text-sm font-semibold text-[#1B2720] tabular-nums">
                        Ticket #{order.ticketNumber}
                      </span>
                      <span className="text-sm text-[#4A5B51] truncate">{order.customerName}</span>
                    </div>
                    <p className="text-xs text-[#64756B] mt-1 truncate">
                      {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onMarkPickedUp(order.id)}
                    className="px-3.5 py-2 min-h-[40px] text-xs font-semibold text-[#1E964F] bg-[#EBF6EF] hover:bg-[#D7ECE0] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Handed Over
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
