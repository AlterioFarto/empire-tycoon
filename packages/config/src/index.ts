import type { GameSettings } from '@monopoly/shared';
import { DEFAULT_SETTINGS } from '@monopoly/shared';

// Keep the shared defaults as the single source of truth so the server,
// local client, and game engine cannot drift apart.
export const DEFAULT_GAME_SETTINGS: GameSettings = { ...DEFAULT_SETTINGS };

export function mergeSettings(base: GameSettings, overrides: Partial<GameSettings>): GameSettings {
  return { ...base, ...overrides };
}
