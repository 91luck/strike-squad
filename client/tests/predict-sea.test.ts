import { describe, expect, it } from 'vitest';
import { Autopilot, Sim, getMission, type PlayerInput } from '@strikesquad/shared';
import { Predictor } from '../src/game/predict';

/**
 * Online play draws your own soldier from the client's prediction. On Sagar Setu he crosses floating stones that
 * sink and a boat that bobs and sails: the prediction must keep him on them, where the server has him, or he is
 * drawn hanging under the boat or a stone (a bug players saw in a friend's room and playing alone online).
 * This runs a server sim and a client predictor side by side over a lagged link, with a computer player's inputs.
 */
describe('prediction on moving surfaces', () => {
  it('keeps your soldier on the stones and the boat, where the server has him', () => {
    const sim = new Sim({ seed: 3, settings: { difficulty: 'normal', mission: 'astra-2' } });
    sim.addPlayer({ id: 'p0', name: 'P', slot: 0, hero: 0 });
    const pr = new Predictor(sim.tickRate, getMission('astra-2'));
    const ap = new Autopilot(1);
    const HALF = 2; // one-way latency, ticks
    const sent = new Map<number, PlayerInput>();
    const predY = new Map<number, number>();
    const inbox: { at: number; s: ReturnType<Sim['snapshot']>; ack: number }[] = [];
    let seq = 0;
    let checked = 0;
    let worst = 0;
    for (let t = 0; t < sim.tickRate * 240 && sim.phase !== 'ended'; t++) {
      const p = sim.players.get('p0')!;
      p.invulnUntil = 1e12;
      const input = ap.decide(sim, p);
      seq++;
      sent.set(seq, input);
      pr.smooth(sim.dt);
      pr.step(seq, input);
      predY.set(seq, pr.pose().y);
      const arrived = sent.get(seq - HALF);
      if (arrived) p.input = arrived;
      sim.step();
      if (t % 2 === 0) inbox.push({ at: t + HALF, s: sim.snapshot(), ack: Math.max(0, seq - HALF) });
      while (inbox.length && inbox[0]!.at <= t) {
        const m = inbox.shift()!;
        const mine = m.s.players.find((q) => q.id === 'p0');
        if (mine) pr.reconcile(mine, m.ack, { gates: m.s.gates, limitX: m.s.lx, pl: m.s.pl });
      }
      if (sim.phase !== 'playing') continue;
      const standing = sim.plats.some((q) => q.on && p.x > q.x0 && p.x < q.x1 && Math.abs(p.y - q.y) < 1);
      const py = predY.get(seq - HALF);
      if (!standing || py === undefined) continue;
      checked++;
      worst = Math.max(worst, Math.abs(py - p.y));
    }
    expect(checked).toBeGreaterThan(100);
    expect(worst).toBeLessThan(6);
  });
});
