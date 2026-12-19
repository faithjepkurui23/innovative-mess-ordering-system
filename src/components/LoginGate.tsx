import { useState } from 'react';
import { Lock } from 'lucide-react';
import type { AuthRole } from '../types';

interface LoginGateProps {
  role: AuthRole;
  onSignIn: (role: AuthRole) => void;
}

export function LoginGate({ role, onSignIn }: LoginGateProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const isAdmin = role === 'admin';
  const title = isAdmin ? 'Admin Dashboard' : 'Kitchen Display';
  const subtitle = isAdmin
    ? 'Admin sign-in screen for daily sales reports and menu management'
    : 'Staff sign-in screen for live trays and order preparation';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUsername('');
    setPassword('');
    onSignIn(role);
  };

  return (
    <div>
      <section className="bg-[#1E964F] text-white">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10 sm:py-12 text-center">
          <div className="text-xs font-medium text-[#D5F0DF] flex items-center justify-center gap-2">
            <span>Innovative Mess</span>
            <span aria-hidden="true">/</span>
            <span>{title}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight mt-2 text-balance">
            {isAdmin ? 'Admin Sign In' : 'Kitchen Staff Sign In'}
          </h1>
          <p className="text-sm text-[#D7ECE0] mt-2 max-w-xl mx-auto">{subtitle}</p>
        </div>
      </section>

      <div className="max-w-md mx-auto px-4 py-12 sm:py-14">
        <div className="card-soft overflow-hidden">
          <div className="px-6 py-4 bg-[#EBF6EF] border-b border-[#D2E4D9] text-[#1E964F] flex items-center gap-2.5">
            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold">
              {isAdmin ? 'Administrator Login' : 'Staff Login'}
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <p className="text-sm text-[#4A5B51] leading-relaxed">
              {isAdmin
                ? 'Sign in to preview the Admin Dashboard layout and menu editor.'
                : 'Sign in to preview the Kitchen Display layout and ticket board.'}
            </p>

            <div>
              <label
                htmlFor={`${role}-username-input`}
                className="block text-xs font-medium text-[#4A5B51] mb-1.5"
              >
                {isAdmin ? 'Admin ID or Email' : 'Staff ID'}
              </label>
              <input
                id={`${role}-username-input`}
                type="text"
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={isAdmin ? 'e.g. admin@mess.edu' : 'e.g. chef-01'}
                className="w-full px-3.5 py-2.5 text-sm border border-[#D2E4D9] rounded-lg bg-[#FAFDFB] text-[#1B2720] placeholder:text-[#7F8F85] focus:outline-none focus:bg-white focus:border-[#1E964F] transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor={`${role}-password-input`}
                className="block text-xs font-medium text-[#4A5B51] mb-1.5"
              >
                Password
              </label>
              <input
                id={`${role}-password-input`}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full px-3.5 py-2.5 text-sm border border-[#D2E4D9] rounded-lg bg-[#FAFDFB] text-[#1B2720] placeholder:text-[#7F8F85] focus:outline-none focus:bg-white focus:border-[#1E964F] transition-colors"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white bg-[#1E964F] hover:bg-[#146B38] rounded-lg shadow-[0_1px_2px_rgba(20,74,42,0.12)] transition-colors cursor-pointer"
            >
              Sign In
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
