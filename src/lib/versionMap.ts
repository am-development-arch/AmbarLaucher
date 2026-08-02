import defaultBg from '../assets/backgrounds/minecraft.jpg';
import netherBg from '../assets/backgrounds/nether.jpg';
import cavesBg from '../assets/backgrounds/caves.jpg';
import trickyBg from '../assets/backgrounds/tricky.jpg';

/**
 * Maps a Minecraft version string (e.g., "1.16.5") to a specific background image.
 */
export const getBackgroundForVersion = (version?: string | null): string => {
  if (!version) return defaultBg;

  // Nether Update (1.16)
  if (version.startsWith('1.16')) return netherBg;
  
  // Caves & Cliffs (1.17, 1.18)
  if (version.startsWith('1.17') || version.startsWith('1.18')) return cavesBg;

  // Tricky Trials (1.21)
  if (version.startsWith('1.21')) return trickyBg;

  // Add more mappings as needed (e.g. 1.19 Wild Update, 1.20 Trails & Tales)
  
  return defaultBg;
};
