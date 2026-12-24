import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';

interface LoginGateProps {
  role: 'staff' | 'admin';
  onSignIn: (name: string) => void;
  onCancel: () => void;
}

export function LoginGate({ role, onSignIn, onCancel }: LoginGateProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const isAdmin = role === 'admin';
  const title = isAdmin ? 'Admin Dashboard Sign In' : 'Kitchen Staff Sign In';
  const subtitle = isAdmin
    ? 'Sign in to manage menu dishes, stock levels, and daily sales.'
    : 'Sign in to receive customer orders, check off items, and mark meals ready.';

  return (
    <section className="max-w-md mx-auto my-12 px-4">
      <div className="card-soft overflow-hidden">
        <div className="bg-[#1E964F] px-6 py-6 text-white text-center">
          <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center mx-auto mb-3">
            <ShieldCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-xl font-semibold">{title}</h1>
          <p className="text-xs text-[#E6F5EC] mt-1.5 leading-relaxed">{subtitle}</p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = name.trim();
            if (trimmed.length < 2) {
              setError('Please enter your name to continue.');
              return;
            }
            onSignIn(trimmed);
          }}
          className="p-6 space-y-4"
        >
          <div>
            <label htmlFor="gate-name" className="block text-xs font-medium text-[#4A5B51] mb-1.5">
              {isAdmin ? 'Administrator Name' : 'Staff Member Name'}
            </label>
            <input
              id="gate-name"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              placeholder={isAdmin ? 'e.g. Faith' : 'e.g. Peter'}
              maxLength={40}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAFDFB] border border-[#D2E4D9] rounded-lg text-[#1B2720] focus:outline-none focus:bg-white focus:border-[#1E964F]"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-[#B43E32] bg-[#FCF3F2] border border-[#F0D5D2] rounded-lg px-3.5 py-2.5">
              {error}
            </p>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 min-h-[42px] px-4 py-2 text-sm font-medium text-[#1B2720] bg-[#EBF6EF] hover:bg-[#D7ECE0] rounded-lg cursor-pointer"
            >
              Back to Menu
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[42px] px-4 py-2 text-sm font-semibold text-white bg-[#188043] hover:bg-[#146B38] rounded-lg cursor-pointer"
            >
              Continue
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
