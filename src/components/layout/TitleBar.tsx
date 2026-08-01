import React from 'react';
import { Minus, Square, X } from 'lucide-react';
import { invokeCommand } from '../../hooks/useTauriCommand';
import { iconClass, iconProps } from '../../lib/icons';

export const TitleBar: React.FC = () => {
  const handleMinimize = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await invokeCommand('window_minimize');
    } catch (err) {
      console.error('Error minimizando ventana:', err);
    }
  };

  const handleToggleMaximize = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await invokeCommand('window_toggle_maximize');
    } catch (err) {
      console.error('Error maximizando ventana:', err);
    }
  };

  const handleClose = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await invokeCommand('window_close');
    } catch (err) {
      console.error('Error cerrando ventana:', err);
    }
  };

  const controlBtn =
    'p-1.5 rounded-md text-content-muted transition-colors duration-fast ease-smooth hover:bg-surface-hover hover:text-content-primary';

  return (
    <div
      data-tauri-drag-region
      className="h-8 bg-surface-base border-b border-border-subtle flex items-center justify-end px-2 select-none z-50 shrink-0"
    >
      <div className="flex items-center gap-0.5">
        <button onClick={handleMinimize} className={controlBtn} title="Minimizar">
          <Minus {...iconProps('xs')} className={iconClass('xs')} />
        </button>
        <button onClick={handleToggleMaximize} className={controlBtn} title="Maximizar / Restaurar">
          <Square {...iconProps('xs')} className="w-3 h-3" strokeWidth={iconProps('xs').strokeWidth} />
        </button>
        <button
          onClick={handleClose}
          className={`${controlBtn} hover:bg-game-danger hover:text-white`}
          title="Cerrar"
        >
          <X {...iconProps('xs')} className={iconClass('xs')} />
        </button>
      </div>
    </div>
  );
};
