import { useMemo, useState } from 'react';
import { Check, CheckCircle2, ChefHat, Clock } from 'lucide-react';
import type { Order, OrderStatus } from '../types';
import { formatCurrency, formatElapsed, formatTime } from '../utils/format';

interface KitchenViewProps {
  orders: Order[];
  onToggleItemReady: (orderId: string, itemId: string) => void;
  onUpdateStatus: (orderId: string, nextStatus: OrderStatus) => void;
}

type KitchenFilter = 'Preparing' | 'Ready for Pickup' | 'Picked Up';

export function KitchenView({ orders, onToggleItemReady, onUpdateStatus }: KitchenViewProps) {
  const [filter, setFilter] = useState<KitchenFilter>('Preparing');

  const counts = useMemo(
    () => ({
      Preparing: orders.filter((o) => o.orderStatus === 'Preparing').length,
      'Ready for Pickup': orders.filter((o) => o.orderStatus === 'Ready for Pickup').length,
      'Picked Up': orders.filter((o) => o.orderStatus === 'Picked Up').length,
    }),
    [orders]
  );

  const visibleOrders = useMemo(
    () => orders.filter((o) => o.orderStatus === filter),
    [orders, filter]
  );

  return (
    <main className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#1E964F] text-white flex items-center justify-center shrink-0">
            <ChefHat className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#1B2720]">Kitchen Display</h1>
            <p className="text-sm text-[#64756B]">
              Check off prepared items and move orders to the pickup counter.
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-[#EBF6EF] rounded-lg self-start sm:self-auto">
          {(['Preparing', 'Ready for Pickup', 'Picked Up'] as const).map((tab) => {
            const active = filter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  active ? 'bg-[#188043] text-white font-semibold' : 'text-[#4A5B51] hover:text-[#188043]'
                }`}
              >
                {tab} ({counts[tab]})
              </button>
            );
          })}
        </div>
      </div>

      {visibleOrders.length === 0 ? (
        <div className="card-soft p-12 text-center space-y-2">
          <Clock className="w-8 h-8 text-[#58A878] mx-auto" aria-hidden="true" />
          <p className="text-base font-semibold text-[#1B2720]">No orders in {filter}</p>
          <p className="text-sm text-[#64756B]">
            New orders placed from the menu appear here immediately.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleOrders.map((order) => (
            <article key={order.id} className="card-soft overflow-hidden flex flex-col">
              <div className="px-5 py-4 bg-[#1E964F] text-white flex items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-lg font-bold tabular-nums">
                    Ticket #{order.ticketNumber}
                  </p>
                  <p className="text-xs text-[#D5F0DF]">
                    {order.customerName} · {formatElapsed(order.createdAt)}
                  </p>
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums">
                  {formatCurrency(order.totalAmount)}
                </span>
              </div>

              <div className="p-5 flex-1 space-y-3">
                <ul className="divide-y divide-[#EBF6EF]">
                  {order.items.map((item) => (
                    <li key={item.itemId} className="py-2.5 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        disabled={order.orderStatus === 'Picked Up'}
                        onClick={() => onToggleItemReady(order.id, item.itemId)}
                        className="w-full flex items-center justify-between gap-3 text-left cursor-pointer disabled:cursor-default"
                      >
                        <span
                          className={`text-sm ${
                            item.ready ? 'line-through text-[#64756B]' : 'text-[#1B2720] font-medium'
                          }`}
                        >
                          <span className="font-mono font-semibold text-[#188043] mr-2">
                            {item.quantity}×
                          </span>
                          {item.name}
                        </span>
                        <span
                          className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 border ${
                            item.ready
                              ? 'bg-[#188043] border-[#188043] text-white'
                              : 'border-[#D2E4D9] bg-[#FAFDFB]'
                          }`}
                        >
                          {item.ready && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>

                <p className="text-xs text-[#64756B] pt-2 border-t border-[#EBF6EF]">
                  Ordered at {formatTime(order.createdAt)} · {order.paymentMethod}
                </p>
              </div>

              {order.orderStatus !== 'Picked Up' && (
                <div className="px-5 pb-5">
                  {order.orderStatus === 'Preparing' ? (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(order.id, 'Ready for Pickup')}
                      className="w-full min-h-[42px] px-4 py-2 text-sm font-semibold text-white bg-[#188043] hover:bg-[#146B38] rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>Mark Ready for Pickup</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(order.id, 'Picked Up')}
                      className="w-full min-h-[42px] px-4 py-2 text-sm font-semibold text-[#188043] bg-[#EBF6EF] hover:bg-[#D7ECE0] rounded-lg cursor-pointer"
                    >
                      Mark Picked Up
                    </button>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
