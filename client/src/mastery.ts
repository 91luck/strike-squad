/** Optional, permanent skill milestones. No currency, timers, paid boosts or gameplay advantage. */
export const SEALS = [
  { bit: 1, name: 'Dawn', description: 'Win this realm' },
  { bit: 2, name: 'Radiance', description: 'Earn all three stars in one clear' },
  { bit: 4, name: 'Resolve', description: 'Win on Hard difficulty' },
  { bit: 8, name: 'Untouched', description: 'Win with zero personal KOs' },
  { bit: 16, name: 'Tempest', description: 'Win after reaching S or higher style rank' },
] as const;
const KEY = 'strikesquad.mastery.v1';
const STAGES = 10;
const ALL = 31;
type Store = Pick<Storage, 'getItem' | 'setItem'> | null;
export interface MasteryRecord { seals: number; bestScore: number; }
export interface MasteryRun { won: boolean; stars: number; difficulty: string; deaths: number; rank: number; score: number; }
const validStage = (stage: number): boolean => Number.isInteger(stage) && stage >= 1 && stage <= STAGES;
const empty = (): MasteryRecord => ({ seals: 0, bestScore: 0 });
const scoreOf = (v: unknown): number => typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, Math.floor(v))) : 0;
export const sealCount = (mask: number): number => SEALS.filter((s) => (mask & s.bit) !== 0).length;
export class MasteryStore {
  private data: MasteryRecord[] = Array.from({ length: STAGES }, empty);
  constructor(private readonly storage: Store) {
    try {
      const raw: unknown = JSON.parse(storage?.getItem(KEY) ?? 'null');
      if (Array.isArray(raw)) this.data = this.data.map((_, i) => {
        const x = raw[i] as Partial<MasteryRecord> | undefined;
        return { seals: typeof x?.seals === 'number' && Number.isInteger(x.seals) && x.seals >= 0 && x.seals <= ALL ? x.seals : 0, bestScore: scoreOf(x?.bestScore) };
      });
    } catch { /* Storage blocked or invalid: playable in memory. */ }
  }
  get(stage: number): MasteryRecord { return { ...(validStage(stage) ? this.data[stage - 1]! : empty()) }; }
  get total(): number { return this.data.reduce((n, s) => n + sealCount(s.seals), 0); }
  get title(): string { const n = this.total; return n === 50 ? 'Keeper of Dawn' : n >= 35 ? 'Realm Champion' : n >= 20 ? 'Seal Adept' : n >= 5 ? 'Oathbearer' : 'Wayfarer'; }
  record(stage: number, run: MasteryRun): { record: MasteryRecord; newSeals: number; newBest: boolean } {
    const prev = this.get(stage);
    if (!validStage(stage) || !run.won) return { record: prev, newSeals: 0, newBest: false };
    const mask = 1 | (run.stars >= 3 ? 2 : 0) | (run.difficulty === 'hard' ? 4 : 0) | (run.deaths === 0 ? 8 : 0) | (run.rank >= 3 ? 16 : 0);
    const record = { seals: prev.seals | mask, bestScore: Math.max(prev.bestScore, scoreOf(run.score)) };
    this.data[stage - 1] = record;
    try { this.storage?.setItem(KEY, JSON.stringify(this.data)); } catch { /* Keep in-memory data. */ }
    return { record: { ...record }, newSeals: record.seals & ~prev.seals, newBest: record.bestScore > prev.bestScore };
  }
}
