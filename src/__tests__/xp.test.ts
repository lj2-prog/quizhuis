import { describe, test, expect } from 'vitest';
import { xpForLevel, levelFromXp, computeXpGain } from '../lib/xp';

describe('xpForLevel', () => {
  test('level 1 requires 0 XP', () => {
    expect(xpForLevel(1)).toBe(0);
  });

  test('level 2 requires 400 XP', () => {
    expect(xpForLevel(2)).toBe(400);
  });

  test('level 3 requires 900 XP', () => {
    expect(xpForLevel(3)).toBe(900);
  });

  test('level 5 requires 2500 XP', () => {
    expect(xpForLevel(5)).toBe(2500);
  });

  test('level 0 or below treated as level 1 (0 XP)', () => {
    expect(xpForLevel(0)).toBe(0);
    expect(xpForLevel(-1)).toBe(0);
  });
});

describe('levelFromXp', () => {
  test('0 XP is level 1', () => {
    expect(levelFromXp(0)).toBe(1);
  });

  test('just below level 2 threshold stays level 1', () => {
    expect(levelFromXp(399)).toBe(1);
  });

  test('exactly at level 2 threshold is level 2', () => {
    expect(levelFromXp(400)).toBe(2);
  });

  test('just above level 2 threshold is still level 2', () => {
    expect(levelFromXp(401)).toBe(2);
  });

  test('just below level 3 threshold is level 2', () => {
    expect(levelFromXp(899)).toBe(2);
  });

  test('exactly at level 3 threshold is level 3', () => {
    expect(levelFromXp(900)).toBe(3);
  });

  test('large XP value produces correct level', () => {
    // xpForLevel(10) = 100 * 100 = 10000
    expect(levelFromXp(10000)).toBe(10);
  });

  test('levelFromXp and xpForLevel are consistent inverses', () => {
    for (let n = 1; n <= 20; n++) {
      expect(levelFromXp(xpForLevel(n))).toBe(n);
    }
  });
});

describe('computeXpGain', () => {
  test('score 0 gives minimum 10 XP', () => {
    expect(computeXpGain(0)).toBe(10);
  });

  test('score below floor threshold also gives 10 XP', () => {
    expect(computeXpGain(40)).toBe(10); // 40/5 = 8 < 10
  });

  test('score 50 gives exactly 10 XP (floor boundary)', () => {
    expect(computeXpGain(50)).toBe(10); // 50/5 = 10
  });

  test('score 500 gives 100 XP', () => {
    expect(computeXpGain(500)).toBe(100);
  });

  test('score 1000 gives 200 XP', () => {
    expect(computeXpGain(1000)).toBe(200);
  });

  test('fractional result is floored', () => {
    expect(computeXpGain(103)).toBe(20); // 103/5 = 20.6 → 20
  });
});
