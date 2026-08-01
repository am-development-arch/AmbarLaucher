import React, { useState, useEffect } from 'react';
import { Download, Sparkles } from 'lucide-react';
import { iconClass, iconProps } from '../../lib/icons';
import { useDownloadStore } from '../../stores/useDownloadStore';

const MINECRAFT_FACTS = [
  "¿Sabías que? Los Creepers nacieron por un error al intentar crear el modelo 3D de un cerdo.",
  "¿Sabías que? Si nombras a una oveja 'jeb_', su lana cambiará constantemente de color.",
  "¿Sabías que? Si nombras a cualquier mob 'Dinnerbone' o 'Grumm', este se pondrá patas arriba.",
  "¿Sabías que? El sonido chillón de los Ghasts es la grabación del gato del compositor C418 durmiendo.",
  "¿Sabías que? Darle una galleta a un loro en Minecraft causará que este muera en el juego.",
  "¿Sabías que? El primer nombre con el que Notch creó Minecraft fue simplemente 'Cave Game'.",
  "¿Sabías que? Un día completo en el juego (día y noche) dura exactamente 20 minutos reales.",
  "¿Sabías que? Los gatos ahuyentan a los Creepers y los Phantoms, por lo que son excelentes guardianes.",
  "¿Sabías que? Si le pones una etiqueta llamada 'Toast' a un conejo, cambiará a una textura conmemorativa.",
  "¿Sabías que? El bloque de Netherita y sus herramientas flotan sobre la lava sin quemarse.",
  "¿Sabías que? Los Endermen hablan en inglés distorsionado y al revés (dicen 'Hi', 'Hello', 'What's up').",
  "¿Sabías que? La dragona del End tiene un nombre oficial otorgado por Notch: 'Jean?'.",
  "¿Sabías que? En las versiones alpha, las calabazas eran más difíciles de encontrar que los diamantes.",
  "¿Sabías que? El disco de música '11' contiene sonidos escalofriantes de un jugador huyendo y prendiendo fuego.",
  "¿Sabías que? Las brujas no reciben daño por ahogamiento ni por sus propias pociones de veneno."
];

interface FooterBarProps {
  onOpenConsole?: () => void;
}

export const FooterBar: React.FC<FooterBarProps> = () => {
  const { isDownloading, activeDownload } = useDownloadStore();
  const [currentFactIndex, setCurrentFactIndex] = useState(0);

  // Pick a random initial fact and change every 15 seconds
  useEffect(() => {
    setCurrentFactIndex(Math.floor(Math.random() * MINECRAFT_FACTS.length));

    const interval = setInterval(() => {
      setCurrentFactIndex((prev) => (prev + 1) % MINECRAFT_FACTS.length);
    }, 15000);

    return () => clearInterval(interval);
  }, []);

  const handleNextFact = () => {
    setCurrentFactIndex((prev) => (prev + 1) % MINECRAFT_FACTS.length);
  };

  return (
    <footer className="h-10 bg-surface border-t border-border-subtle px-4 flex items-center justify-between gap-4 text-xs text-content-secondary select-none shrink-0">
      {/* Minecraft Random Facts */}
      <div 
        onClick={handleNextFact}
        className="flex items-center gap-2 min-w-0 cursor-pointer hover:text-content-primary transition-colors duration-fast group"
        title="Haz clic para ver otro dato curioso"
      >
        <Sparkles {...iconProps('xs')} className={`${iconClass('xs')} text-primary shrink-0 group-hover:rotate-12 transition-transform duration-fast`} />
        <span className="font-medium text-xs text-content-secondary group-hover:text-content-primary truncate transition-colors duration-fast">
          {MINECRAFT_FACTS[currentFactIndex]}
        </span>
      </div>

      {/* Live Download Progress if active */}
      {isDownloading && activeDownload && (
        <div className="flex items-center gap-3 shrink-0 min-w-[200px] max-w-xs ml-auto">
          <Download
            {...iconProps('xs')}
            className={`${iconClass('xs')} text-primary shrink-0 animate-bounce`}
          />
          <span className="text-[10px] text-content-muted truncate max-w-[100px]">
            {activeDownload.file_name}
          </span>
          <div className="progress-track flex-1 min-w-[60px]">
            <div
              className="progress-fill"
              style={{ width: `${Math.min(100, Math.max(0, activeDownload.percentage))}%` }}
            />
          </div>
          <span className="text-[11px] font-mono font-bold text-primary shrink-0">
            {activeDownload.percentage.toFixed(0)}%
          </span>
        </div>
      )}
    </footer>
  );
};
