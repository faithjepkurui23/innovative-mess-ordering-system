import { useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Smartphone,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import type { MenuCategory, MenuItem, Order, PaymentMethod } from '../types';
import { formatCurrency } from '../utils/format';

interface CustomerViewProps {
  menu: MenuItem[];
  tray: Record<string, number>;
  onUpdateTrayItem: (itemId: string, delta: number) => void;
  onClearTray: () => void;
  onPlaceOrder: (paymentMethod: PaymentMethod, customerName: string) => Promise<Order>;
  onMarkPickedUp: (orderId: string) => Promise<void>;
  readyAlerts: Order[];
  onDismissReadyAlert: (orderId: string) => void;
  mobileTrayOpen: boolean;
  onCloseMobileTray: () => void;
}

const CATEGORIES: Array<'All' | MenuCategory> = [
  'All',
  'Mains',
  'Breads & Snacks',
  'Drinks',
];

export function CustomerView({
  menu,
  tray,
  onUpdateTrayItem,
  onClearTray,
  onPlaceOrder,
  onMarkPickedUp,
  readyAlerts,
  onDismissReadyAlert,
  mobileTrayOpen,
  onCloseMobileTray,
}: CustomerViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | MenuCategory>('All');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [mpesaPhone, setMpesaPhone] = useState('');
  const [mpesaPin, setMpesaPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const filteredMenu = useMemo(() => {
    if (selectedCategory === 'All') return menu;
    return menu.filter((item) => item.category === selectedCategory);
  }, [menu, selectedCategory]);

  const trayLines = useMemo(() => {
    return Object.entries(tray)
      .filter(([, qty]) => qty > 0)
      .map(([itemId, qty]) => {
        const dish = menu.find((m) => m.id === itemId);
        if (!dish) return null;
        return {
          item: dish,
          quantity: qty,
          lineTotal: dish.price * qty,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [tray, menu]);

  const totalAmount = useMemo(
    () => trayLines.reduce((sum, line) => sum + line.lineTotal, 0),
    [trayLines]
  );
  const totalCount = trayLines.reduce((sum, line) => sum + line.quantity, 0);

  const handleConfirmPayment = async () => {
    if (!/^\d{4}$/.test(mpesaPin.trim())) {
      setOrderError('Please enter your 4-digit M-Pesa PIN.');
      return;
    }
    setSubmitting(true);
    setOrderError(null);
    try {
      const created = await onPlaceOrder('M-Pesa', customerName);
      setPaymentModalOpen(false);
      setMpesaPin('');
      onCloseMobileTray();
      setConfirmedOrder(created);
    } catch (err) {
      setOrderError(err instanceof Error ? err.message : 'Unable to submit order.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderTrayContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 py-4 bg-[#1E964F] text-white flex items-center justify-between gap-4">
        <h2 className="font-display text-base font-semibold">Your Tray</h2>
        {trayLines.length > 0 && (
          <button
            type="button"
            onClick={onClearTray}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D7ECE0] hover:text-white transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear</span>
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-5 bg-white">
        {trayLines.length === 0 ? (
          <div className="py-12 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#EBF6EF] text-[#188043] flex items-center justify-center mx-auto mb-3.5">
              <ShoppingBag className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-[#1B2720]">Tray is empty</p>
            <p className="text-xs text-[#64756B] mt-1 leading-relaxed">
              Select food from the menu to add it here.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#EBF6EF]">
            {trayLines.map(({ item, quantity, lineTotal }) => {
              const canAddMore = item.availableStock > 0;
              return (
                <li key={item.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1B2720] leading-snug">
                        {item.name}
                      </p>
                      <p className="text-xs text-[#64756B] mt-0.5 tabular-nums">
                        {formatCurrency(item.price)} each
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-[#1B2720] tabular-nums shrink-0">
                      {formatCurrency(lineTotal)}
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="inline-flex items-center border border-[#D2E4D9] rounded-lg bg-[#FAFDFB]">
                      <button
                        type="button"
                        aria-label={`Remove one ${item.name}`}
                        onClick={() => onUpdateTrayItem(item.id, -1)}
                        className="w-9 h-9 flex items-center justify-center text-[#1E964F] hover:bg-[#EBF6EF] rounded-l-lg transition-colors cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-8 text-center text-sm font-mono font-medium tabular-nums text-[#1B2720]">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Add one ${item.name}`}
                        disabled={!canAddMore}
                        onClick={() => onUpdateTrayItem(item.id, 1)}
                        className="w-9 h-9 flex items-center justify-center text-[#1E964F] hover:bg-[#EBF6EF] disabled:opacity-40 disabled:cursor-not-allowed rounded-r-lg transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onUpdateTrayItem(item.id, -quantity)}
                      className="text-xs text-[#64756B] hover:text-[#B43E32] transition-colors cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="px-5 py-4 border-t border-[#DCE8E0] bg-[#F0F6F2]">
        <div className="flex items-center justify-between text-base font-semibold text-[#1B2720]">
          <span>Total Amount</span>
          <span className="font-mono text-lg text-[#1E964F] tabular-nums">
            {formatCurrency(totalAmount)}
          </span>
        </div>

        <button
          type="button"
          disabled={trayLines.length === 0}
          onClick={() => {
            setOrderError(null);
            setMpesaPin('');
            setPaymentModalOpen(true);
          }}
          className="mt-3.5 w-full min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white bg-[#1E964F] hover:bg-[#146B38] disabled:bg-[#D2E4D9] disabled:text-[#64756B] disabled:cursor-not-allowed rounded-lg shadow-[0_1px_2px_rgba(20,74,42,0.12)] transition-colors cursor-pointer tabular-nums"
        >
          Make Payment
        </button>
      </div>
    </div>
  );

  return (
    <div>
      {/* Calm Dark Forest Hero Banner */}
      <section className="bg-[#1E964F] text-white">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10 sm:py-12 text-center">
          <div className="text-xs font-medium text-[#D5F0DF] flex items-center justify-center gap-2">
            <span>Innovative Mess</span>
            <span aria-hidden="true">/</span>
            <span>Order Menu</span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight mt-2 text-balance">
            Mess Meal Ordering Portal
          </h1>
          <p className="text-sm text-[#D7ECE0] mt-2 max-w-xl mx-auto">
            Select your meal, review your tray, and pay instantly
          </p>
        </div>
      </section>

      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-9">
        {/* Real-time Pickup Notification */}
        {readyAlerts.length > 0 && (
          <section aria-live="polite" className="mb-7 space-y-3">
            {readyAlerts.map((order) => (
              <div
                key={order.id}
                className="bg-[#EBF6EF] border border-[#C5E0D0] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-[#1E964F] text-white flex items-center justify-center shrink-0">
                    <Bell className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-display text-base font-semibold text-[#1B2720]">
                      Order #{order.ticketNumber} is Ready for Pickup
                    </p>
                    <p className="text-sm text-[#4A5B51] mt-0.5">
                      {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onMarkPickedUp(order.id);
                      onDismissReadyAlert(order.id);
                    }}
                    className="px-4 py-2 min-h-[40px] text-sm font-semibold text-white bg-[#1E964F] hover:bg-[#146B38] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Picked Up
                  </button>
                  <button
                    type="button"
                    onClick={() => onDismissReadyAlert(order.id)}
                    className="px-3.5 py-2 min-h-[40px] text-sm font-medium text-[#1B2720] bg-white hover:bg-[#F6F9F7] border border-[#D2E4D9] rounded-lg transition-colors cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </section>
        )}

        {/* Order Confirmation */}
        {confirmedOrder && (
          <section className="mb-7 bg-[#EBF6EF] border border-[#C5E0D0] rounded-xl p-4 sm:px-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#1E964F] shrink-0" aria-hidden="true" />
              <p className="text-sm font-medium text-[#1B2720]">
                Order #{confirmedOrder.ticketNumber} payment confirmed &amp; sent to kitchen ·{' '}
                <span className="font-mono font-semibold tabular-nums text-[#1E964F]">
                  {formatCurrency(confirmedOrder.totalAmount)}
                </span>{' '}
                ({confirmedOrder.paymentMethod})
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmedOrder(null)}
              className="text-xs font-medium text-[#4A5B51] hover:text-[#1E964F] transition-colors cursor-pointer"
            >
              Close
            </button>
          </section>
        )}

        {/* Strictly Menu + Tray */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-8 items-start">
          <section>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-4 border-b border-[#DCE8E0]">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#1B2720]">
                  Available Dishes Today
                </h2>
                <p className="text-sm text-[#4A5B51] mt-1">
                  Choose a dish below to add it to your meal tray.
                </p>
              </div>

              {/* Category Tabs */}
              <div
                role="tablist"
                aria-label="Menu Categories"
                className="inline-flex items-center gap-1 p-1 bg-[#EBF6EF] rounded-lg overflow-x-auto max-w-full"
              >
                {CATEGORIES.map((category) => {
                  const active = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCategory(category)}
                      className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#1E964F] text-white font-semibold shadow-[0_1px_2px_rgba(20,74,42,0.12)]'
                          : 'text-[#4A5B51] hover:text-[#1E964F]'
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredMenu.map((item) => {
                const inTray = tray[item.id] || 0;
                const soldOut = item.availableStock <= 0;
                const lowStock = item.availableStock > 0 && item.availableStock <= 5;
                const imgFailed = failedImages[item.id];

                return (
                  <article
                    key={item.id}
                    className="card-soft card-soft-hover overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[4/3] bg-[#EBF6EF] overflow-hidden">
                      {!imgFailed ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-[#EBF6EF] text-[#4A5B51] p-4 text-center">
                          <Utensils className="w-7 h-7 mb-2" aria-hidden="true" />
                          <span className="text-xs font-medium">{item.name}</span>
                        </div>
                      )}
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-1.5 text-xs text-[#64756B] mb-1">
                          <span>{item.category}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-medium tabular-nums ${
                              soldOut
                                ? 'text-[#B43E32]'
                                : lowStock
                                  ? 'text-[#B46A1A]'
                                  : 'text-[#188043]'
                            }`}
                          >
                            {soldOut ? 'Sold out' : `${item.availableStock} left`}
                          </span>
                        </div>

                        <h3 className="font-display text-base font-semibold text-[#1B2720] leading-snug">
                          {item.name}
                        </h3>
                        <p className="text-xs text-[#4A5B51] mt-1 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#EBF6EF] flex items-center justify-between gap-3">
                        <span className="font-mono text-base font-semibold text-[#1B2720] tabular-nums">
                          {formatCurrency(item.price)}
                        </span>

                        {inTray === 0 ? (
                          <button
                            type="button"
                            disabled={soldOut}
                            onClick={() => onUpdateTrayItem(item.id, 1)}
                            className="px-4 py-2 min-h-[40px] text-sm font-semibold text-white bg-[#1E964F] hover:bg-[#146B38] disabled:bg-[#DCE8E0] disabled:text-[#7F8F85] disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {soldOut ? 'Sold out' : 'Add'}
                          </button>
                        ) : (
                          <div className="inline-flex items-center border border-[#BADAC7] rounded-lg bg-[#EBF6EF]">
                            <button
                              type="button"
                              aria-label={`Remove one ${item.name}`}
                              onClick={() => onUpdateTrayItem(item.id, -1)}
                              className="w-9 h-9 flex items-center justify-center text-[#1E964F] hover:bg-[#D7ECE0] rounded-l-lg transition-colors cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <span className="w-8 text-center text-sm font-mono font-semibold text-[#1B2720] tabular-nums">
                              {inTray}
                            </span>
                            <button
                              type="button"
                              aria-label={`Add one ${item.name}`}
                              disabled={soldOut}
                              onClick={() => onUpdateTrayItem(item.id, 1)}
                              className="w-9 h-9 flex items-center justify-center text-[#1E964F] hover:bg-[#D7ECE0] disabled:opacity-40 disabled:cursor-not-allowed rounded-r-lg transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Desktop Sticky Tray */}
          <aside className="hidden lg:block sticky top-24 card-soft overflow-hidden max-h-[calc(100vh-120px)]">
            {renderTrayContent()}
          </aside>
        </div>
      </div>

      {/* Mobile Tray Drawer */}
      {mobileTrayOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Your Tray"
          className="fixed inset-0 z-40 lg:hidden flex justify-end bg-[#0F2619]/35 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-md bg-white h-full flex flex-col shadow-xl">
            <div className="px-4 py-3 border-b border-[#DCE8E0] flex items-center justify-between bg-[#F6F9F7]">
              <span className="font-display font-semibold text-sm text-[#1B2720]">
                Tray ({totalCount})
              </span>
              <button
                type="button"
                aria-label="Close tray"
                onClick={onCloseMobileTray}
                className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-[#EBF6EF] text-[#1B2720] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">{renderTrayContent()}</div>
          </div>
        </div>
      )}

      {/* Direct M-Pesa Payment Prompt */}
      {paymentModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="M-Pesa Payment Prompt"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F2619]/40 backdrop-blur-[2px]"
        >
          <div className="bg-white rounded-xl shadow-[0_20px_50px_-15px_rgba(20,74,42,0.28)] max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 bg-[#1E964F] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-5 h-5 text-[#D5F0DF]" aria-hidden="true" />
                <h2 className="font-display text-lg font-semibold">M-Pesa Payment</h2>
              </div>
              <button
                type="button"
                aria-label="Close payment prompt"
                onClick={() => {
                  setPaymentModalOpen(false);
                  setMpesaPin('');
                  setOrderError(null);
                }}
                className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-white/15 text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleConfirmPayment();
              }}
              className="p-6 space-y-4"
            >
              <div className="bg-[#EBF6EF] border border-[#D2E4D9] rounded-xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#188043]">M-Pesa STK Prompt</p>
                  <p className="text-sm font-medium text-[#1B2720] mt-0.5">
                    {totalCount} item{totalCount === 1 ? '' : 's'} · Innovative Mess
                  </p>
                </div>
                <div className="font-mono text-2xl font-bold text-[#1E964F] tabular-nums">
                  {formatCurrency(totalAmount)}
                </div>
              </div>

              <div>
                <label htmlFor="pay-name" className="block text-xs font-medium text-[#4A5B51] mb-1.5">
                  Your Name (optional)
                </label>
                <input
                  id="pay-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Faith"
                  maxLength={40}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg text-[#1B2720] placeholder:text-[#7F8F85] focus:outline-none focus:bg-white focus:border-[#1E964F] transition-colors"
                />
              </div>

              <div>
                <label htmlFor="mpesa-phone" className="block text-xs font-medium text-[#4A5B51] mb-1.5">
                  M-Pesa Phone Number (optional)
                </label>
                <input
                  id="mpesa-phone"
                  type="tel"
                  value={mpesaPhone}
                  onChange={(e) => setMpesaPhone(e.target.value)}
                  placeholder="07XX XXX XXX"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg text-[#1B2720] placeholder:text-[#7F8F85] focus:outline-none focus:bg-white focus:border-[#1E964F] transition-colors"
                />
              </div>

              <div>
                <label htmlFor="mpesa-pin-input" className="block text-xs font-medium text-[#4A5B51] mb-1.5">
                  Enter your 4-digit M-Pesa PIN
                </label>
                <input
                  id="mpesa-pin-input"
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  autoFocus
                  required
                  value={mpesaPin}
                  onChange={(e) => {
                    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 4);
                    setMpesaPin(digitsOnly);
                    setOrderError(null);
                  }}
                  placeholder="••••"
                  className="w-full px-4 py-3 text-center text-2xl tracking-[0.6em] font-mono bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg text-[#1B2720] placeholder:text-[#7F8F85] focus:outline-none focus:bg-white focus:border-[#1E964F] transition-colors"
                />
              </div>

              {orderError && (
                <p className="text-xs font-medium text-[#B43E32] bg-[#FCF3F2] border border-[#F0D5D2] rounded-lg px-3.5 py-2.5">
                  {orderError}
                </p>
              )}

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setPaymentModalOpen(false);
                    setMpesaPin('');
                    setOrderError(null);
                  }}
                  className="flex-1 min-h-[44px] px-4 py-2 text-sm font-medium text-[#1B2720] bg-[#EBF6EF] hover:bg-[#D7ECE0] rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || mpesaPin.length !== 4}
                  className="flex-1 min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-[#1E964F] hover:bg-[#146B38] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-[0_1px_2px_rgba(20,74,42,0.12)] transition-colors cursor-pointer tabular-nums"
                >
                  {submitting ? 'Processing...' : `Pay ${formatCurrency(totalAmount)}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
