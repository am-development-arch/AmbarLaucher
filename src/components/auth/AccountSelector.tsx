import React from 'react';
import { UserCheck, Trash2, Plus, Check } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';

interface AccountSelectorProps {
  onAddNewAccount: () => void;
  onClose: () => void;
}

export const AccountSelector: React.FC<AccountSelectorProps> = ({
  onAddNewAccount,
  onClose,
}) => {
  const { accounts, activeAccount, setActiveAccount, removeAccount } = useAuthStore();

  return (
    <div className="p-4 bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-2xl shadow-xl w-72 space-y-3">
      <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-2">
        <h4 className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">
          Cuentas Microsoft
        </h4>
        <span className="text-[10px] bg-ambar-500/10 text-ambar-500 font-semibold px-2 py-0.5 rounded-full">
          {accounts.length} vinculadas
        </span>
      </div>

      <div className="space-y-1.5 max-h-60 overflow-y-auto">
        {accounts.map((acc) => {
          const isActive = activeAccount?.uuid === acc.uuid;
          return (
            <div
              key={acc.uuid}
              onClick={() => {
                setActiveAccount(acc.uuid);
                onClose();
              }}
              className={`flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition border ${
                isActive
                  ? 'bg-ambar-500/10 border-ambar-500/40 text-[var(--text-primary)]'
                  : 'bg-[var(--bg-card)] border-transparent hover:bg-[var(--bg-muted)] text-[var(--text-secondary)]'
              }`}
            >
              <div className="flex items-center gap-2.5 overflow-hidden">
                <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-ambar-500 flex items-center justify-center font-bold text-xs shrink-0">
                  {acc.skin_url ? (
                    <img src={acc.skin_url} alt={acc.username} className="w-full h-full rounded-lg object-cover" />
                  ) : (
                    <UserCheck className="w-4 h-4" />
                  )}
                </div>
                <span className="text-xs font-semibold truncate text-[var(--text-primary)]">
                  {acc.username}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {isActive && <Check className="w-4 h-4 text-ambar-500" />}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeAccount(acc.uuid);
                  }}
                  className="p-1 hover:text-red-500 text-[var(--text-secondary)] transition rounded-md"
                  title="Eliminar cuenta"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <button
        onClick={() => {
          onClose();
          onAddNewAccount();
        }}
        className="w-full py-2 bg-ambar-500 hover:bg-amber-400 text-black font-semibold text-xs rounded-xl flex items-center justify-center gap-2 transition"
      >
        <Plus className="w-4 h-4" />
        <span>Vincular nueva cuenta</span>
      </button>
    </div>
  );
};
