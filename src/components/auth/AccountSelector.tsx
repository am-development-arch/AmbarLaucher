import React from 'react';
import { motion } from 'framer-motion';
import { UserCheck, Trash2, Plus, Check } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { iconClass, iconProps } from '../../lib/icons';
import { fadeInUp } from '../../lib/motion';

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
    <motion.div
      className="p-4 bg-surface border border-border-subtle rounded-2xl shadow-elevated w-72 space-y-3"
      variants={fadeInUp}
      initial="hidden"
      animate="visible"
      exit="exit"
    >
      <div className="flex items-center justify-between border-b border-border-subtle pb-2">
        <h4 className="text-xs font-bold text-content-muted uppercase tracking-wider">
          Cuentas Microsoft
        </h4>
        <span className="text-[10px] bg-primary-subtle text-primary font-semibold px-2 py-0.5 rounded-full border border-primary/20">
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
              className={`flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-colors duration-fast border ${
                isActive
                  ? 'bg-primary-subtle border-primary/40 text-content-primary'
                  : 'bg-surface-elevated border-transparent hover:bg-surface-hover text-content-secondary'
              }`}
            >
              <div className="flex items-center gap-2.5 overflow-hidden">
                <div className="w-7 h-7 rounded-lg bg-primary-muted text-primary flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                  {acc.skin_url ? (
                    <img src={acc.skin_url} alt={acc.username} className="w-full h-full object-cover" />
                  ) : (
                    <UserCheck {...iconProps('sm')} className={iconClass('sm')} />
                  )}
                </div>
                <span className="text-xs font-semibold truncate text-content-primary">{acc.username}</span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {isActive && <Check {...iconProps('sm')} className={`${iconClass('sm')} text-primary`} />}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeAccount(acc.uuid);
                  }}
                  className="p-1 hover:text-game-danger text-content-muted transition-colors duration-fast rounded-md"
                  title="Eliminar cuenta"
                >
                  <Trash2 {...iconProps('xs')} className={iconClass('xs')} />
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
        className="btn-primary w-full text-xs py-2"
      >
        <Plus {...iconProps('sm')} className={iconClass('sm')} />
        <span>Vincular nueva cuenta</span>
      </button>
    </motion.div>
  );
};
