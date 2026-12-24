import { ChefHat, LogOut, ShieldCheck } from 'lucide-react';
import type { AppView, AuthSession } from '../types';
import { formatCurrency } from '../utils/format';

interface TopBarProps {
  activeView: AppView;
  trayCount: number;
  trayTotal: number;
  onOpenTray: () => void;
  session: AuthSession | null;
  onSignOut: () => void;
}

export function TopBar({
  activeView,
  trayCount,
  trayTotal,
  onOpenTray,
  session,
  onSignOut,
}: TopBarProps) {
  if (activeView === 'kitchen') {
    return (
      <header className="sticky top-0 z-30 bg-[#14241C] text-white border-b border-[#233B2F]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#1E964F] flex items-center justify-center shrink-0">
              <ChefHat className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-base font-semibold leading-tight truncate">
                Innovative Mess
              </p>
              <p className="text-xs text-[#9DC5AD] leading-tight">Kitchen Display</p>
            </div>
          </div>

          {session && (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-semibold text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out ({session.name})</span>
            </button>
          )}
        </div>
      </header>
    );
  }

  if (activeView === 'admin') {
    return (
      <header className="sticky top-0 z-30 bg-white border-b border-[#DCE8E0]">
        <div className="h-1.5 bg-[#146B38]" aria-hidden="true" />
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#EBF6EF] text-[#188043] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-base font-bold leading-tight text-[#1B2720] truncate">
                Innovative Mess
              </p>
              <p className="text-xs text-[#64756B] leading-tight">Admin Console</p>
            </div>
          </div>

          {session && (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-semibold text-[#188043] bg-[#EBF6EF] hover:bg-[#D7ECE0] rounded-lg transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out ({session.name})</span>
            </button>
          )}
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-30 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#DCE8E0]">
      <div className="h-1.5 bg-[#1E964F]" aria-hidden="true" />
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        <div className="min-w-0">
          <p className="font-display text-lg font-bold tracking-tight text-[#1E964F] leading-tight truncate">
            Innovative Mess
          </p>
          <p className="text-[11px] text-[#64756B] leading-tight">Customer Ordering</p>
        </div>

        <button
          type="button"
          onClick={onOpenTray}
          className="px-4 py-2 min-h-[40px] text-sm font-semibold text-white bg-[#188043] hover:bg-[#146B38] rounded-lg shadow-[0_1px_2px_rgba(20,74,42,0.12)] transition-colors whitespace-nowrap cursor-pointer tabular-nums shrink-0"
        >
          Tray ({trayCount}) · {formatCurrency(trayTotal)}
        </button>
      </div>
    </header>
  );
}
