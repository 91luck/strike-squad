import { describe, expect, it } from 'vitest';
import { MasteryStore, sealCount } from '../src/mastery';
const win = { won: true, stars: 3, difficulty: 'hard', deaths: 0, rank: 4, score: 150 };
const memory = () => {
  const values = new Map<string, string>();
  return { getItem: (k: string) => values.get(k) ?? null, setItem: (k: string, v: string) => { values.set(k, v); } };
};
describe('Realm mastery', () => {
  it('earns all five seals and does not double-award or reduce a personal best', () => {
    const m = new MasteryStore(null);
    expect(m.record(1, win).newSeals).toBe(31);
    expect(m.record(1, { ...win, score: 10 }).newSeals).toBe(0);
    expect(m.get(1)).toEqual({ seals: 31, bestScore: 150 });
    expect(sealCount(m.get(1).seals)).toBe(5);
  });
  it('does not award losses or invalid realm numbers', () => {
    const m = new MasteryStore(null);
    expect(m.record(1, { ...win, won: false }).newSeals).toBe(0);
    expect(m.record(0, win).newSeals).toBe(0);
    expect(m.record(11, win).newSeals).toBe(0);
    expect(m.total).toBe(0);
  });
  it('accumulates different seals across wins and reloads persisted progress', () => {
    const storage = memory();
    const m = new MasteryStore(storage);
    expect(m.record(2, { ...win, stars: 1, difficulty: 'easy', deaths: 1, rank: 0 }).newSeals).toBe(1);
    expect(m.record(2, win).newSeals).toBe(30);
    expect(new MasteryStore(storage).total).toBe(5);
  });
  it('tolerates corrupted storage and grants the final title only for all realms', () => {
    const storage = memory();
    storage.setItem('strikesquad.mastery.v1', '{broken');
    const m = new MasteryStore(storage);
    expect(m.total).toBe(0);
    for (let i = 1; i <= 10; i++) m.record(i, win);
    expect(m.total).toBe(50);
    expect(m.title).toBe('Keeper of Dawn');
  });
});
