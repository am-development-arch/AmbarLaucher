import React from 'react';
import { Minus, Square, X } from 'lucide-react';
import { invokeCommand } from '../../hooks/useTauriCommand';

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

  return (
    <div
      data-tauri-drag-region
      className="h-8 bg-[#121110] border-b border-[#26211c] flex items-center justify-end px-2 select-none z-50 shrink-0"
    >
      {/* Window Control Buttons Only (No logo or title text) */}
      <div className="flex items-center gap-1">
        <button
          onClick={handleMinimize}
          className="p-1.5 hover:bg-[#26211c] text-[#8c8375] hover:text-white transition rounded-md cursor-pointer"
          title="Minimizar"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={handleToggleMaximize}
          className="p-1.5 hover:bg-[#26211c] text-[#8c8375] hover:text-white transition rounded-md cursor-pointer"
          title="Maximizar / Restaurar"
        >
          <Square className="w-3 h-3" />
        </button>
        <button
          onClick={handleClose}
          className="p-1.5 hover:bg-red-600 text-[#8c8375] hover:text-white transition rounded-md cursor-pointer ml-0.5"
          title="Cerrar"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
