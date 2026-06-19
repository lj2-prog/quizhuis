import { motion } from 'framer-motion';
import { xpForLevel } from '../../lib/xp';

interface XpBarProps {
  totalXp: number;
  level: number;
}

export function XpBar({ totalXp, level }: XpBarProps) {
  const xpAtLevelStart = xpForLevel(level);
  const xpForNextLevel = xpForLevel(level + 1);
  const xpInLevel = totalXp - xpAtLevelStart;
  const xpNeeded = xpForNextLevel - xpAtLevelStart;
  const progress = Math.min(1, xpInLevel / xpNeeded);

  return (
    <div className="w-full max-w-md">
      <div className="mb-1 flex items-center justify-between text-sm text-white/70">
        <span className="font-bold text-white">⭐ Level {level}</span>
        <span>{xpInLevel} / {xpNeeded} XP</span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-white/10">
        <motion.div
          className="h-full rounded-full bg-yellow-400"
          initial={{ width: 0 }}
          animate={{ width: `${progress * 100}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}
