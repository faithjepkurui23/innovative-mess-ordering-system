import { Lock } from 'lucide-react';
import { formatCurrency } from '../utils/format';

export type StationView = 'customer' | 'kitchen' | 'counter';

interface TopBarProps {
  activeView: StationView;
  onSelectView: (view: StationView) => void;
  trayCount: number;
  trayTotal: number;
  activeKitchenCount: number;
  pendingPaymentCount: number;
  kitchenUnlocked: boolean;
  adminUnlocked: boolean;
  onPrimaryAction: () => void;
}

export function TopBar({
  activeView,
  onSelectView,
  trayCount,
  trayTotal,
  activeKitchenCount,
  pendingPaymentCount,
  kitchenUnlocked,
  adminUnlocked,
  onPrimaryAction,
}: TopBarProps) {
  const navItems: Array<{ id: StationView; label: string; locked?: boolean }> = [
    { id: 'customer', label: 'Order Menu' },
    {
      id: 'kitchen',
      label:
        kitchenUnlocked && activeKitchenCount > 0
          ? `Kitchen Display (${activeKitchenCount})`
          : 'Kitchen Display',
      locked: !kitchenUnlocked,
    },
    {
      id: 'counter',
      label:
        adminUnlocked && pendingPaymentCount > 0
          ? `Admin Dashboard (${pendingPaymentCount})`
          : 'Admin Dashboard',
      locked: !adminUnlocked,
    },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#DCE8E0]">
      <div className="h-1.5 bg-[#1E964F]" aria-hidden="true" />
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#menu"
          onClick={(e) => {
            e.preventDefault();
            onSelectView('customer');
          }}
          className="font-display text-lg font-bold tracking-tight text-[#1E964F] whitespace-nowrap shrink-0"
        >
          Innovative Mess
        </a>

        <nav
          aria-label="Station Navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E964F] ${
                  isActive
                    ? 'border-[#1E964F] text-[#188043] font-semibold'
                    : 'border-transparent text-[#4A5B51] hover:text-[#1E964F]'
                }`}
              >
                {item.locked && <Lock className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="px-4 py-2 min-h-[40px] text-sm font-semibold text-white bg-[#188043] hover:bg-[#146B38] rounded-lg shadow-[0_1px_2px_rgba(20,74,42,0.12)] transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E964F]"
          >
            {activeView === 'customer'
              ? `Tray (${trayCount}) · ${formatCurrency(trayTotal)}`
              : 'New Order'}
          </button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <nav
        aria-label="Mobile Station Navigation"
        className="md:hidden border-t border-[#DCE8E0] px-4 py-2 flex items-center gap-2 overflow-x-auto bg-[#F6F9F7]"
      >
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1 transition-colors ${
                isActive
                  ? 'bg-[#1E964F] text-white'
                  : 'text-[#1E964F] hover:bg-[#EBF6EF]'
              }`}
            >
              {item.locked && <Lock className="w-3 h-3" aria-hidden="true" />}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
}
