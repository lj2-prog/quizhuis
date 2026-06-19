export interface Player {
  id: string;
  name: string;
  avatar?: string;
  score: number;
  isSimulated: boolean;
}

export interface PlayerAnswer {
  questionId: string;
  answer: unknown;
  timeRemaining: number;
  score: number;
}

export type PlayerPreset = 'solo' | 'klein' | 'groot';

export interface PlayerProfile {
  id: string;               // stable UUID — disambiguates players with the same name
  name: string;             // display name (not unique)
  totalXp: number;          // cumulative XP across all sessions
  level: number;            // cached level derived from totalXp
  quizzesCompleted: number;
}

export interface PresetConfig {
  count: number;
  accuracyRange: [number, number]; // [min, max] 0-1
  speedRange: [number, number]; // [min, max] seconds
}
