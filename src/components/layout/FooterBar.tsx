import React, { useState, useEffect } from 'react';
import { Download, Sparkles } from 'lucide-react';
import { iconClass, iconProps } from '../../lib/icons';
import { useDownloadStore } from '../../stores/useDownloadStore';

const MINECRAFT_FACTS = [
  "Did you know? Creepers were created by mistake when trying to model a 3D pig.",
  "Did you know? Naming a sheep 'jeb_' makes its wool continuously cycle through rainbow colors.",
  "Did you know? Naming any mob 'Dinnerbone' or 'Grumm' turns it upside down.",
  "Did you know? The Ghast's high-pitched sound is actually a recording of C418's sleeping cat.",
  "Did you know? Feeding a cookie to a parrot in Minecraft will kill it.",
  "Did you know? The original name Notch gave to Minecraft was simply 'Cave Game'.",
  "Did you know? A full day-night cycle in Minecraft lasts exactly 20 real-life minutes.",
  "Did you know? Cats scare away Creepers and Phantoms, making them excellent guardians.",
  "Did you know? Naming a rabbit 'Toast' changes its texture to a special memory skin.",
  "Did you know? Netherite blocks and tools float on lava without burning.",
  "Did you know? Endermen speak distorted, reversed English words like 'Hi', 'Hello', and 'What's up'.",
  "Did you know? The Ender Dragon's official name given by Notch is 'Jean?'.",
  "Did you know? In Alpha versions, pumpkins were rarer to find than diamonds.",
  "Did you know? Music Disc 11 contains eerie sounds of a player running and lighting fires.",
  "Did you know? Witches do not take damage from drowning or their own poison potions."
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
        title="Click to see another fun fact"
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
