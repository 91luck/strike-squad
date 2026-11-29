import {
  BOSS_RULES,
  BULLET_KINDS,
  GAME_CONFIG,
  WEAPON_KINDS,
  SAGA,
  isSagaId,
  heroOf,
  rankName,
  type BossKind,
  type BossRule,
  type Faction,
  type LevelDef,
  POWER_KINDS,
  isPower,
  type PowerKind,
  type PlayerSnapshot,
  type SimEvent,
  type Snapshot,
  type StyleTag,
  type Vyuha,
  type MountKind,
  styleOf,
} from '@strikesquad/shared';

/** What each ride is called, and what its power (on the KNIFE button) is called. */
const RIDE_NAME: Record<MountKind, string> = {
  bike: 'WAR BIKE',
  jeep: 'ARMOURED JEEP',
  jetsuit: 'JET SUIT',
  horse: 'WAR HORSE',
  tiger: 'BAGH, THE TIGER',
  elephant: 'GAJ, THE WAR ELEPHANT',
  baaz: 'BAAZ, THE GREAT HAWK',
};
const RIDE_POWER: Record<MountKind, string> = {
  bike: 'Nitro',
  jeep: 'Rockets',
  jetsuit: 'Missiles',
  horse: 'Charge',
  tiger: 'Pounce',
  elephant: 'Stomp',
  baaz: 'Dive',
};
import { ASURA_LOOKS, BOSS_TITLES, sagaMoveTips, type AsuraLook } from './asura-art';
import type { Music } from '../audio/music';
import type { Sfx } from '../audio/sfx';
import type { Settings } from '../settings';
import { $, el } from '../ui/dom';
import { Renderer, type DrawOptions } from './renderer';
import { CHAPTERS, GOAL_TEXT, SURPRISE_LINES } from '../story';
import { Comms, openingLines, type CommsCast } from './comms';
import { hasBoss3d } from './boss3d';

/** Names and one-line tips for the boss intro card. */
export const BOSS_INFO: Record<BossKind, { name: string; sub: string; tip: string }> = {
  walker: {
    name: 'WARHOUND',
    sub: 'Assault walker',
    tip: 'Red glow = charge! Double jump over it or dash through. Jump the shockwaves.',
  },
  gunship: {
    name: 'VULTURE',
    sub: 'Attack gunship',
    tip: 'Keep moving under the bombs. Shoot or knife the missiles out of the air.',
  },
  boss: {
    name: 'IRON FORTRESS',
    sub: 'Final stronghold · 3 phases',
    tip: 'Low laser: JUMP. High laser: DUCK or slide. Everyone, unleash your supers!',
  },
  vriksha: {
    name: 'JWALA VRIKSH-ASUR',
    sub: 'The burning banyan · 2 phases',
    tip: 'Jump the roots. Fruit falls on the glowing marks. When its bark hardens, climb the boughs and hit its heart.',
  },
  darpan: {
    name: 'DARPAN-ASUR',
    sub: 'The great mirror of the hall of illusions',
    tip: 'While it shines it turns every shot back at you: hold fire. Strike when it goes dull after its reflections, or dull it with MAYASTRA.',
  },
  vishdhar: {
    name: 'VISHDHAR',
    sub: 'The many-hooded serpent of the poisoned lake',
    tip: 'His scales turn your shots. Jump onto his heads, one after another. Stay out of the poison.',
  },
  aandhi: {
    name: 'AANDHI',
    sub: 'The false sage of Meghgiri',
    tip: 'His guise turns half your blows. Hit him while his arms are up holding a storm, and crouch into the wind. VAYUSTRA turns his storm on him.',
  },
  saptashir: {
    name: 'SAPTASHIR',
    sub: 'The seven-headed king of the golden city',
    tip: 'His heads take your shots and grow back. Cut all seven, then pour fire into him before they return. When he charges PRALAY, fire the squad PARAMASTRA: it strikes his heart.',
  },
  jodasur: {
    name: 'JODASUR',
    sub: 'King of Rajgarh, born in two halves',
    tip: 'Boulders, a pounce, a bull charge. Bring him down and he splits: stand between the halves and shoot each one OUTWARD to push them apart before they join again. Turn his TEJ orb back with the altar astra.',
  },
  suryakavach: {
    name: 'SURYAKAVACH',
    sub: 'Who holds the gate of the bhanwarvyuh',
    tip: 'While the sun shines no blow touches him (his boon). Fight his maharathis and wait for the eclipse, or throw CHAKRAM to cover the sun yourself. Then everyone fire!',
  },
  maniyodha: {
    name: 'MANIYODHA',
    sub: "the guru's son, the jewel on his brow",
    tip: 'Arrows in fans, agnibaan fire running along the ground, a leaping cut if you get close. When he calls SAMARPANASTRA: STOP FIRING until it passes. Then he is spent and open.',
  },
  raakhasur: {
    name: 'RAAKHASUR',
    sub: 'Whose touch turns any head to ash',
    tip: 'His body shrugs off weapons. Never let his burning hand reach you. When Nartaki dances, copy her pose with the arrow keys each beat: he copies her and burns himself, then he is wide open.',
  },
  chhaya: {
    name: 'CHHAYA',
    sub: 'The shadow-catcher of the southern sea',
    tip: 'A dark pool follows your shadow: step off it before her hand comes up. Strike while her jaws hang open.',
  },
};

/** Boss names per themed faction (the army keeps WARHOUND, VULTURE and the IRON FORTRESS). */
const FACTION_NAME: Record<Exclude<Faction, 'army'>, Partial<Record<BossKind, string>>> = {
  pharaoh: {
    walker: 'GIANT SCORPION',
    gunship: 'SUN FALCON',
    boss: 'JACKAL COLOSSUS',
    vriksha: 'JWALA VRIKSH-ASUR',
  },
  norse: { walker: 'DIRE WOLF', gunship: 'THUNDER WARDEN', boss: 'FROST GIANT' },
  marble: { walker: 'BULL TITAN', gunship: 'STORM HARPY', boss: 'SKY TYRANT' },
  demon: {
    walker: 'INFERNO BEAST',
    gunship: 'FIRE DRAGON',
    boss: 'DEMON KING',
    vriksha: 'JWALA VRIKSH-ASUR',
  },
  void: {
    walker: 'XENO CRAWLER',
    gunship: 'UFO MOTHERSHIP',
    boss: 'HIVE QUEEN',
    vriksha: 'JWALA VRIKSH-ASUR',
  },
};

/** Boss subtitles per themed faction (same attacks as the army machines, different creatures). */
const FACTION_SUB: Record<Exclude<Faction, 'army'>, Partial<Record<BossKind, string>>> = {
  pharaoh: {
    walker: 'Giant scorpion',
    gunship: 'Sun falcon',
    boss: 'Living statue · 3 phases',
    vriksha: 'JWALA VRIKSH-ASUR',
  },
  norse: {
    walker: 'Giant wolf',
    gunship: 'Thunder warden',
    boss: 'Frost giant · 3 phases',
    vriksha: 'JWALA VRIKSH-ASUR',
  },
  marble: {
    walker: 'Bull-headed brute',
    gunship: 'Storm harpy',
    boss: 'Sky tyrant · 3 phases',
    vriksha: 'JWALA VRIKSH-ASUR',
  },
  demon: {
    walker: 'Demon beast',
    gunship: 'Fire dragon',
    boss: 'Demon throne · 3 phases',
    vriksha: 'JWALA VRIKSH-ASUR',
  },
  void: {
    walker: 'Xeno crawler',
    gunship: 'Alien saucer',
    boss: 'Hive queen · 3 phases',
    vriksha: 'JWALA VRIKSH-ASUR',
  },
};

/** Saga boss subtitles: the asura host's champions. */
const SAGA_SUB: Partial<Record<BossKind, string>> = {
  walker: 'Asura champion',
  gunship: 'Sky rakshasa',
  boss: 'Asura lord · 3 phases',
  vriksha: 'The burning banyan · 2 phases',
};

/** Power names, icons and what they do (HUD and pickup banners). */
export const POWER_INFO: Record<PowerKind, { name: string; icon: string; tip: string }> = {
  agni: { name: 'AGNI ASTRA', icon: '🔥', tip: 'Fire wave + burning ground' },
  jal: { name: 'JAL ASTRA', icon: '🌧', tip: 'Rain: puts out walls of fire' },
  vayu: { name: 'VAYU ASTRA', icon: '🌪', tip: 'Gust: blows enemies and shots away' },
  singularity: { name: 'BLACK HOLE', icon: '🕳', tip: 'Swallows enemies and their shots' },
  naga: { name: 'NAAGASTRA', icon: '🐍', tip: 'Three serpents that hunt the nearest foes' },
  shyen: {
    name: 'SHYENASTRA',
    icon: '🦅',
    tip: 'Wipes enemy serpents and shots from the sky, crushes flyers',
  },
  chakram: {
    name: 'CHAKRAM',
    icon: '☸',
    tip: 'The discus: hits six foes in turn, then comes back',
  },
  vidyut: {
    name: 'VIDYUTASTRA',
    icon: '🔱',
    tip: 'A new form every call: trident, spirit or fire rain',
  },
  tej: { name: 'TEJASTRA', icon: '☀', tip: 'Turns a boss’s golden orb back on the boss' },
  maya: { name: 'MAYASTRA', icon: '◈', tip: 'Shows every illusion as it is; dulls the mirror' },
};

/** Wire index of a tej orb. */
const ORB = BULLET_KINDS.indexOf('orb');

/** Boss astra banners: the call, and what to do about it. */
const BOSS_ASTRA_TEXT: Record<BossRule, { call: string; tip: string }> = {
  naga: { call: '🐍 NAAGASTRA!', tip: 'Serpents incoming: shoot them, dash, or call SHYEN' },
  samarpan: { call: '🏹 SAMARPANASTRA!', tip: 'STOP FIRING: lay down your weapons and it spares you' },
  tej: { call: '☀ TEJASTRA!', tip: 'Grab the TEJ altar and turn the orb back' },
  pralay: {
    call: '✴ PRALAY!',
    tip: 'Answer it with the PARAMASTRA, or dash at the last moment',
  },
};

const STYLE_TEXT: Record<StyleTag, string> = {
  parry: 'PARRY!',
  melee: 'KNIFE KILL',
  slide: 'SLIDE KILL',
  air: 'AIR KILL',
  multi: 'MULTI KILL!',
  shield: 'SHIELD BROKEN',
};

const RANK_COLORS = ['#a3e635', '#38bdf8', '#facc15', '#fb923c', '#f43f5e', '#e879f9'];

/**
 * Everything the player sees during a mission, shared by online and solo modes: canvas drawing, HUD (health,
 * super meter, combo and style rank, boss bar, arena status), boss intro cards, notices, countdown, KO panel, and
 * sound/particle reactions to sim events.
 */
/** The battle arrays: the name shown with the wave, and how it comes at you. */
const VYUHA_TEXT: Record<Vyuha, [string, string]> = {
  chakra: ['CHAKRA VYUHA', 'the wheel rises all round you — break out of the ring'],
  ardha: ['ARDHA-CHANDRA VYUHA', 'the half-moon closes from both ends — do not get caught between the horns'],
  makara: ['MAKARA VYUHA', 'the heavy jaw is in front — the other shuts behind you'],
  suchi: ['SUCHI VYUHA', 'the needle: one long file through one gate — hold the mouth'],
  vajra: ['VAJRA VYUHA', 'the thunderbolt drops on you from the sky — keep moving'],
  shyen: ['SHYEN VYUHA', 'the eagle: a beak in front, wings overhead, the body behind'],
};

/** The name of the level's final arena (the stage boss). */
function finalArenaName(level: { arenas: readonly { gate: number; name: string }[] }): string | null {
  return level.arenas.find((a) => a.gate === -1)?.name ?? null;
}

export class MatchView {
  /** Said as the next match begins, instead of the stage's own line (the daily trial sets it). */
  intro: string | null = null;
  readonly renderer: Renderer;
  private names = new Map<string, string>();
  private meId = '';
  private lastCountdown = -1;
  private fps = 0;
  private frames = 0;
  private fpsSince = 0;
  private bannerTimer = 0;
  private introTimer = 0;
  /**
   * Banner traffic control: one message at a time, never over the boss card. A banner that arrives while the
   * boss card is up, or within a second of an urgent (red) banner, waits in a short queue and plays after it.
   */
  private introUntil = 0;
  private bannerShownAt = 0;
  private bannerUrgent = false;
  /** Jwala's chase is announced once a run (view.ts 'chase'). */
  private chaseWarned = false;
  private bannerQueue: { text: string; bad: boolean }[] = [];
  private pumpTimer = 0;
  private coachUntil = 0;
  private nextFireSound = 0;
  private lastHitSound = 0;
  private lastZone = '';
  private lastRest = -1;
  private hpLag = 100;
  private bossLag = 1;
  private lastCombo = 0;
  private comboAt = 0;
  private lastRank = -1;
  /** The sky-fire hint has been shown this stage. */
  private skyWarned = false;
  private ultReady = false;
  /** Snapshot-confirmed counters for tests / the debug hook. */
  stats = { kills: 0, ults: 0, bestCombo: 0, bossesDown: 0 };

  constructor(
    canvas: HTMLCanvasElement,
    private readonly sfx: Sfx,
    private readonly settings: () => Settings,
  ) {
    this.renderer = new Renderer(canvas, { allow3d: true });
    window.addEventListener('resize', () => this.renderer.resize());
    window.addEventListener('orientationchange', () => window.setTimeout(() => this.renderer.resize(), 150));
  }

  begin(meId: string, first: Snapshot, level: LevelDef): void {
    this.renderer.setLevel(level);
    this.comms.clear();
    this.rideLabel(null);
    this.holdSeen = false;
    this.chaseWarned = false;
    this.meId = meId;
    this.stats = { kills: 0, ults: 0, bestCombo: 0, bossesDown: 0 };
    this.lastCountdown = -1;
    this.lastZone = '';
    this.lastRest = -1;
    this.hpLag = 100;
    this.bossLag = 1;
    this.lastCombo = 0;
    this.lastRank = -1;
    this.ultReady = false;
    this.rememberNames(first);
    const me = first.players.find((p) => p.id === meId);
    if (me) {
      const hero = heroOf(me.hr);
      Renderer.drawIcon($('hud-portrait') as HTMLCanvasElement, hero.id);
      $('hud-name').textContent = me.n;
      $('hud').style.setProperty('--me', hero.color);
      $('hud-ult-label').textContent = hero.ultName;
      $('btn-touch-ult').textContent = hero.ultName.split(' ')[0] ?? 'SUPER';
    }
    $('killfeed').replaceChildren();
    $('banner').classList.remove('show');
    this.bannerQueue = [];
    this.introUntil = 0;
    window.clearTimeout(this.pumpTimer);
    $('boss-bar').hidden = true;
    $('boss-intro').hidden = true;
    $('combo').hidden = true;
    $('hud-arena').hidden = true;
    this.renderer.reset();
    this.renderer.resize();
  }

  resize(): void {
    this.renderer.resize();
  }

  private rememberNames(s: Snapshot): void {
    for (const p of s.players) this.names.set(p.id, p.n);
  }

  private nameOf(id: string): string {
    return id === this.meId ? 'You' : (this.names.get(id) ?? 'A friend');
  }

  // ------------------------------------------------------------ events

  onEvents(events: readonly SimEvent[]): void {
    const reduce = this.settings().reduceMotion;
    const r = this.renderer;
    for (const ev of events) {
      switch (ev.e) {
        case 'ehit':
          r.impact(ev.x, ev.y, '#fde68a', reduce);
          if (performance.now() - this.lastHitSound > 70) {
            this.lastHitSound = performance.now();
            this.sfx.play('hit');
          }
          break;
        case 'ekill': {
          const boss = ev.kind === 'walker' || ev.kind === 'gunship' || ev.kind === 'boss';
          // Saga troopers dissolve into their host's light; machines and bosses still blow up.
          // a foe with death frames falls where it stood instead
          if (r.enemyDied(ev.id, ev.kind)) {
            /* its death plays in the renderer */
          } else if (!boss && isSagaId(r.level.id) && ev.kind !== 'turret' && ev.kind !== 'drone')
            r.dissolve(ev.x, ev.y, reduce);
          else r.explosion(ev.x, ev.y, boss, reduce);
          this.sfx.play('explode');
          if (ev.by === this.meId) {
            if (!reduce) {
              this.hitStopUntil = performance.now() + 70;
              r.shake(4);
            }
            this.stats.kills++;
            r.floatText(ev.x, ev.y - 20, `+${ev.pts}`, '#fde047');
          }
          break;
        }
        case 'boom':
          r.explosion(ev.x, ev.y, ev.r >= 60, reduce, ev.r);
          if (ev.r >= 40) this.sfx.play('explode');
          break;
        case 'hurt':
          if (ev.id === this.meId) {
            r.flash('#ef4444', Math.min(0.4, 0.12 + ev.dmg / 60));
            if (!reduce) r.shake(3 + ev.dmg / 4);
            this.sfx.play('hit');
          }
          break;
        case 'ko':
          if (ev.id === this.meId) {
            r.flash('#7f1d1d', 0.5);
            this.sfx.play('defeat');
          } else {
            this.notice(`💥 ${this.nameOf(ev.id)} got knocked out`, 'bad');
            this.sfx.play('beep');
          }
          break;
        case 'respawn':
          if (ev.id === this.meId) this.showBanner('Back in the fight!');
          else this.notice(`${this.nameOf(ev.id)} is back`);
          break;
        case 'life':
          this.notice(`♥ +1 squad life (${ev.lives})`);
          break;
        case 'chase':
          r.shake(reduce ? 0 : 6);
          this.sfx.play('explode');
          // said once a run; after that the flames and the shake say it
          if (!this.chaseWarned) {
            this.chaseWarned = true;
            this.showBanner('Jwala burns behind you — keep moving!', true);
          }
          break;
        case 'regain':
          // the carried astra came back through fighting: a sound, and the chip's count goes up
          if (ev.id === this.meId) this.sfx.play('powerup');
          break;
        case 'pickup':
          if (ev.kind === 'medkit') {
            this.sfx.play('powerup');
            const n = ev.healed.length;
            if (ev.healed.includes(this.meId) || ev.by === this.meId)
              this.showBanner(n > 1 ? `Med-kit healed ${n} soldiers!` : 'Healed!');
          } else {
            const label = isPower(ev.kind)
              ? `${POWER_INFO[ev.kind].icon} ${POWER_INFO[ev.kind].name} · ${POWER_INFO[ev.kind].tip}`
              : GAME_CONFIG.weapons[ev.kind].label;
            if (ev.by === this.meId) {
              this.sfx.play('powerup');
              // An astra never raises a banner: the held-astra chip and the glowing ASTRA button say it all.
              if (!isPower(ev.kind)) this.showBanner(`${label}!`);
            } else if (!isPower(ev.kind)) this.notice(`${this.nameOf(ev.by)} got the ${label}`);
          }
          break;
        case 'arena': {
          const a = this.renderer.level.arenas[ev.id];
          if (!a || a.boss) break;
          this.sfx.play('beep');
          // the battle array this wave comes in: its name with the wave call, how to meet it as a side note
          const vy = ev.vy ? VYUHA_TEXT[ev.vy] : null;
          if (ev.secs !== undefined) {
            // a hold-out: one call at the start; the countdown in the HUD does the rest
            if (ev.wave === 1) this.showBanner(`⚠ ${a.name}! Survive ${ev.secs} seconds`, true);
          } else if (ev.wave === 1) this.showBanner(`⚠ ${a.name}! Area locked`, true);
          else
            this.showBanner(
              vy ? `Wave ${ev.wave} of ${ev.of} — ${vy[0]}` : `Wave ${ev.wave} of ${ev.of}`,
              true,
            );
          if (vy) this.notice(`${vy[0]}: ${vy[1]}`);
          if (!reduce && ev.wave === 1) r.shake(4);
          break;
        }
        case 'clear': {
          const a = this.renderer.level.arenas[ev.id];
          this.sfx.play('victory');
          if (a && !a.boss) this.showBanner(a.survive > 0 ? 'YOU HELD! Move up!' : 'AREA CLEAR — move up!');
          break;
        }
        case 'gate':
          r.gateOpened(ev.id, reduce);
          break;
        case 'checkpoint':
          this.sfx.play('go');
          this.notice('🚩 Checkpoint reached');
          break;
        case 'bossWake':
          this.music?.play('boss', this.stageNum());
          this.bossArena = this.renderer.level.arenas[ev.arena]?.name ?? null;
          this.bossIntro(ev.kind, this.renderer.level.arenas[ev.arena]?.name);
          if (this.chapter() && this.renderer.level.arenas[ev.arena]?.gate === -1)
            this.comms.say(this.chapter()?.boss ?? [], this.cast(), 3300);
          break;
        case 'bossPhase':
          if (this.chapter() && this.bossArena === finalArenaName(this.renderer.level))
            this.comms.say(
              [this.chapter()?.rage].filter((l) => l !== undefined),
              this.cast(),
              1200,
            );
          r.flash('#ffffff', 0.35);
          if (!reduce) r.shake(10);
          this.sfx.play('explode');
          this.showBanner(
            ev.kind === 'vriksha'
              ? 'Its bark hardens! Climb the boughs and strike the burning heart.'
              : isSagaId(this.renderer.level.id)
                ? ev.phase >= 3
                  ? `FINAL PHASE — ${this.bossName(ev.kind)} unleashes everything!`
                  : `${this.bossName(ev.kind)} grows stronger: new moves!`
                : ev.kind === 'boss'
                  ? ev.phase === 2
                    ? 'PHASE 2 — drones and ground slams!'
                    : 'FINAL PHASE — it’s enraged!'
                  : `${this.bossName(ev.kind)} is enraged!`,
            true,
          );
          break;
        case 'bossDown': {
          if (this.chapter() && this.bossArena === finalArenaName(this.renderer.level))
            this.comms.say(this.chapter()?.down ?? [], this.cast(), 500);
          this.music?.play('stage', this.stageNum());
          this.stats.bossesDown++;
          for (let i = 0; i < 5; i++)
            r.explosion(ev.x - 50 + i * 25, ev.y - 30 - ((i * 37) % 120), true, reduce);
          r.flash('#ffffff', 0.6);
          this.sfx.play('victory');
          this.showBanner(
            `${this.bossName(ev.kind)} ${this.renderer.level.faction === 'army' ? 'DESTROYED' : 'DEFEATED'}!`,
          );
          $('boss-bar').hidden = true;
          break;
        }
        case 'ult': {
          if (ev.id === this.meId) this.stats.ults++;
          const hero = heroOf(this.heroOfPlayer(ev.id));
          r.ultEffect(ev, hero.color, reduce);
          this.sfx.play('powerup');
          this.sfx.play('explode');
          if (ev.id === this.meId)
            // your own super: the full-screen cut-in says its name (cutin.ts)
            r.powerCutIn(
              hero.id,
              hero.ultName,
              ev.sync ? 'SYNC ×1.5' : hero.name.toUpperCase(),
              hero.color,
              '#fde047',
              false,
            );
          else this.showBanner(`${this.nameOf(ev.id)}: ${hero.ultName}!${ev.sync ? '  ⚡ SYNC ×1.5' : ''}`);
          break;
        }
        case 'ride': {
          r.rideEffect(ev, reduce);
          if (ev.on === 1) this.sfx.play('powerup');
          else if (ev.lost === 1) this.sfx.play('explode');
          if (ev.id === this.meId) {
            if (ev.on === 1) this.showBanner(`${RIDE_NAME[ev.k]}! KNIFE: ${RIDE_POWER[ev.k]}`);
            else if (ev.lost === 1) this.showBanner('Sawari gayi! Back to your feet', true);
            this.rideLabel(ev.on === 1 ? ev.k : null);
          }
          break;
        }
        case 'rpow': {
          r.ridePowerEffect(ev, reduce);
          this.sfx.play(ev.k === 'jeep' || ev.k === 'elephant' ? 'explode' : 'powerup');
          break;
        }
        case 'astra': {
          // No banner and no feed line, for anyone's astra: the astra shows itself (astra-cine.ts).
          // No name on screen either: the aahvaan (astra-aahvaan.ts) shows the call, and the release and the
          // strike shake the screen in their own time.
          r.astraEffect(ev, reduce, ev.id === this.meId, this.heroOfPlayer(ev.id));
          this.sfx.play(ev.kind === 'singularity' ? 'explode' : 'astra');
          break;
        }
        case 'bossAstra': {
          r.bossAstraEffect(ev, reduce);
          // No banners here either. What to do about a boss astra is the one-line instruction box in the HUD
          // (updateHud), which stays up for as long as the astra is live; the outcome shows in the effect.
          if (ev.phase === 0) this.sfx.play('beep');
          else if (ev.phase === 1) this.sfx.play('explode');
          else if (ev.phase === 2 || ev.phase === 3) this.sfx.play('victory');
          break;
        }
        case 'immune':
          if (Math.random() < 0.3) r.styleText(ev.x, ev.y, 'IMMUNE', false);
          break;
        case 'param':
          r.paramEffect(ev, reduce);
          if (ev.phase === 0) this.sfx.play('beep');
          else {
            this.sfx.play('explode');
            this.sfx.play('victory');
          }
          break;
        case 'style':
          r.styleText(ev.x, ev.y, STYLE_TEXT[ev.t], ev.id === this.meId);
          if (ev.t === 'parry') this.sfx.play('beep');
          break;
        case 'start': {
          this.sfx.play('go');
          this.music?.play('stage', this.stageNum());
          this.skyWarned = false;
          // what sets this stage apart, said once as it begins
          const stage = SAGA.find((x) => x.id === r.level.id);
          if (this.intro) this.showBanner(this.intro);
          else if (stage && stage.num > 1) this.showBanner(`Stage ${stage.num} · ${stage.twist}`);
          // the story: the chapter opens on the radio once the stage's own banner has had its moment
          if (stage && !this.intro) {
            this.comms.say(openingLines(stage.id), this.cast(), 1600);
            // and what this stage asks of the squad
            this.comms.say([{ who: 'vani', text: GOAL_TEXT[stage.id].start }], this.cast(), 1700);
          }
          break;
        }
        case 'hazard':
          this.sfx.play('beep');
          if (!this.skyWarned) {
            // said once a stage; after that the hazard speaks for itself
            this.skyWarned = true;
            this.notice(
              ev.kind === 'skyfall'
                ? '☄ Sky fire! Step off the marked ground'
                : ev.kind === 'tremor'
                  ? '〰 Tremor! Jump the shockwave'
                  : ev.kind === 'raid'
                    ? '🪽 Raiders behind you!'
                    : '🌑 Maya: darkness falls. Stay together',
            );
          }
          break;
        case 'surprise': {
          // something new breaks out (where and what changes every run): a banner, a word from Vani, a jolt
          const sp = SURPRISE_LINES[ev.kind];
          if (sp) {
            this.showBanner(sp.banner, ev.kind !== 'blessing');
            const line = sp.lines[this.surpriseN++ % sp.lines.length] ?? '';
            this.comms.say([{ who: 'vani', text: line }], this.cast(), 400, true);
          }
          if (ev.kind === 'blessing') {
            r.flash('#fde68a', 0.35);
            this.sfx.play('powerup');
          } else {
            if (!reduce) r.shake(6);
            this.sfx.play('beep');
          }
          break;
        }
        case 'goal': {
          const id = this.renderer.level.id;
          if (!isSagaId(id)) break;
          const txt = GOAL_TEXT[id];
          if (ev.k === 'item') {
            this.sfx.play('powerup');
            r.spark(ev.x, ev.y, '#fde68a', 16, reduce, 200);
            if (txt.item) this.comms.say([{ who: 'vani', text: txt.item }], this.cast(), 0, true);
          } else if (ev.k === 'done') {
            this.sfx.play('victory');
            r.flash('#fde68a', 0.3);
            this.showBanner(`★ ${txt.title.toUpperCase()}: DONE! Healed, supers charged, +1500`);
            this.comms.say([{ who: 'vani', text: txt.done }], this.cast(), 300, true);
          } else {
            this.sfx.play('beep');
            this.comms.say([{ who: 'vani', text: txt.fail }], this.cast(), 300, true);
          }
          break;
        }
        case 'portal':
          r.portal(ev.x, ev.y, ev.how, performance.now());
          break;
        case 'blink': {
          const look = this.bossLook();
          r.blink(ev.x, ev.y, look?.glow ?? '#c084fc', reduce);
          if (ev.out === 0) this.sfx.play('beep');
          break;
        }
        case 'elite':
          r.explosion(ev.x, ev.y, true, reduce);
          if (ev.by === this.meId) {
            this.sfx.play('powerup');
            this.showBanner('★ ELITE DOWN! Super charged, health back');
          } else this.notice(`★ ${this.nameOf(ev.by)} took down an elite`);
          break;
        case 'secret':
          r.flash('#fde047', 0.35);
          r.spark(ev.x, ev.y, '#fde047', reduce ? 8 : 30, reduce, 220);
          this.sfx.play('victory');
          if (ev.by === this.meId) {
            this.showBanner('🗝 SECRET FOUND! Hidden astra stash');
            this.onSecret?.();
          } else this.notice(`🗝 ${this.nameOf(ev.by)} found the hidden stash!`);
          break;
        default:
          break;
      }
    }
  }

  /** The score (set by main); the view switches stage and boss themes. */
  music: Music | null = null;

  /** Saga stage number 1..10, or 0 outside the saga (its theme picks the raga). */
  private stageNum(): number {
    const id = this.renderer.level.id;
    return isSagaId(id) ? Number(id.slice(6)) : 0;
  }

  /** Told when this player finds a stage's hidden stash. */
  onSecret: (() => void) | null = null;

  /** The look of the boss now fighting (saga), for effect colours. */
  private bossLook(): AsuraLook | null {
    const st = this.bossArena ? styleOf(this.bossArena) : null;
    return st ? (ASURA_LOOKS[st.id] ?? null) : null;
  }

  /** Told when a samarpanastra starts or ends (the input holds auto-fire during it). */
  onStorm: ((on: boolean) => void) | null = null;

  private heroIds = new Map<string, number>();
  private heroOfPlayer(id: string): number {
    return this.heroIds.get(id) ?? 0;
  }

  /** `title`: the arena's name (e.g. TWIN SCORPIONS) when it differs from the boss's own. */
  /** The boss's own name in this mission's faction. */
  private bossName(kind: BossKind): string {
    // Saga bosses are named by their arenas (JWALA-ASUR, VISHARAJ, ...).
    if (isSagaId(this.renderer.level.id) && this.bossArena) return this.bossArena;
    const faction = this.renderer.level.faction;
    return faction === 'army' ? BOSS_INFO[kind].name : (FACTION_NAME[faction][kind] ?? BOSS_INFO[kind].name);
  }

  private bossArena: string | null = null;

  /** A hold's banner has been shown this mission. */
  private holdSeen = false;
  /** Surprises so far this mission (to vary Vani's words). */
  private surpriseN = 0;

  /** The story's radio (comms.ts). */
  readonly comms = new Comms();

  /** This saga stage's chapter of the story, if this is a saga stage. */
  private chapter(): (typeof CHAPTERS)[keyof typeof CHAPTERS] | undefined {
    const id = this.renderer.level.id;
    return isSagaId(id) ? CHAPTERS[id] : undefined;
  }

  /** Who is talking: your hero, and the boss now fighting (its rendered face, if it has one). */
  private cast(): CommsCast {
    const hero = heroOf(this.heroOfPlayer(this.meId));
    const arena = this.bossArena ?? finalArenaName(this.renderer.level);
    const key = arena?.toLowerCase();
    return {
      hero: hero.id,
      heroName: hero.name,
      boss: key && hasBoss3d(key) ? key : undefined,
      bossName: arena ?? undefined,
    };
  }

  private bossIntro(kind: BossKind, title = this.bossName(kind)): void {
    const info = BOSS_INFO[kind];
    const faction = this.renderer.level.faction;
    $('boss-intro-name').textContent = title;
    const rules = this.renderer.level.arenas.find((a) => a.name === title)?.rules ?? [];
    const style = isSagaId(this.renderer.level.id) ? styleOf(title) : null;
    $('boss-intro-sub').textContent =
      faction === 'army'
        ? info.sub
        : style
          ? (BOSS_TITLES[style.id] ?? SAGA_SUB[kind] ?? info.sub)
          : isSagaId(this.renderer.level.id)
            ? (SAGA_SUB[kind] ?? info.sub)
            : (FACTION_SUB[faction][kind] ?? info.sub);
    // A boss that calls astras: its card says how to answer them; a saga boss also names its own moves.
    const tips = rules.map((r) => `${BOSS_ASTRA_TEXT[r].call} ${BOSS_ASTRA_TEXT[r].tip}`);
    if (style) tips.push(...sagaMoveTips(style));
    $('boss-intro-tip').textContent = tips.length ? tips.join(' · ') : info.tip;
    $('boss-name').textContent = title;
    const card = $('boss-intro');
    // no title card: the boss's name sits on its health bar; the fight starts with the fight
    card.hidden = true;
    if (card.hidden) return;
    card.hidden = false;
    card.classList.remove('show');
    void card.offsetWidth; // restart the animation
    card.classList.add('show');
    window.clearTimeout(this.introTimer);
    this.introTimer = window.setTimeout(() => {
      card.hidden = true;
    }, 2600);
    // the card owns the top of the screen for its 2.6 s: banners wait, and it hides the controls card
    const now = performance.now();
    this.introUntil = now + 2600;
    // a banner the card cuts short (shown under 1.5 s ago) plays again after the card
    const b = $('banner');
    if (b.classList.contains('show') && now - this.bannerShownAt < 1500 && b.textContent)
      this.bannerQueue.unshift({ text: b.textContent, bad: b.classList.contains('bad') });
    b.classList.remove('show');
    this.hideCoach();
    this.pumpBanners(3250);
    this.sfx.play('beep');
    this.renderer.shake(8);
    this.bossLag = 1;
    $('boss-bar').hidden = false;
  }

  /** The stage goal chip under the progress bar: what to do, how far, how long. */
  private updateGoal(s: Snapshot): void {
    const chip = $('goal');
    const g = s.gl;
    const id = this.renderer.level.id;
    // (in a boss fight the boss's bar has that place, and the goal is decided by then)
    if (!g || !isSagaId(id) || s.phase === 'countdown' || s.boss) {
      chip.hidden = true;
      return;
    }
    const txt = GOAL_TEXT[id];
    chip.hidden = false;
    $('goal-title').textContent = txt.title;
    const timed = g.t !== undefined;
    $('goal-prog').textContent =
      g.s === 1
        ? '✓ DONE'
        : g.s === 2
          ? '✗ missed'
          : g.k === 'race'
            ? `${g.t ?? 0}s`
            : g.k === 'hold'
              ? g.z
                ? `${Math.round(g.z[2] * 100)}% · ${g.t ?? 0}s`
                : 'ahead'
              : `${g.d}/${g.n}`;
    // a hold begins: say so once
    if (g.z && !this.holdSeen) {
      this.holdSeen = true;
      this.showBanner(`🛡 ${txt.title.toUpperCase()}! The way on opens when the bar is full`, true);
    }
    chip.classList.toggle('done', g.s === 1);
    chip.classList.toggle('fail', g.s === 2);
    chip.classList.toggle('urgent', g.s === 0 && timed && (g.t ?? 99) <= 10);
  }

  /**
   * Shouted text over the action is gone from play (no names, no "AREA CLEAR!", no "KNIFE KILL": the game says it
   * with what happens, the radio's slim subtitle and the HUD). Kept as a no-op so the call sites document the
   * moments; `forceBanner` still shows the few texts a test or a lesson needs.
   */
  showBanner(_text: string, _bad = false): void {
    // intentionally silent
  }

  forceBanner(text: string, bad = false): void {
    const b = $('banner');
    const now = performance.now();
    const showing = b.classList.contains('show');
    const wait = Math.max(
      this.introUntil - now,
      showing && this.bannerUrgent && !bad ? 1000 - (now - this.bannerShownAt) : 0,
    );
    if (wait > 0) {
      if (!this.bannerQueue.some((q) => q.text === text)) this.bannerQueue.push({ text, bad });
      // only the latest few matter; an old "wave 2" is useless once wave 3 is called
      while (this.bannerQueue.length > 3) this.bannerQueue.shift();
      this.pumpBanners(wait + 50);
      return;
    }
    b.textContent = text;
    b.classList.toggle('bad', bad);
    b.classList.add('show');
    this.bannerShownAt = now;
    this.bannerUrgent = bad;
    window.clearTimeout(this.bannerTimer);
    this.bannerTimer = window.setTimeout(() => b.classList.remove('show'), 2200);
    if (this.bannerQueue.length) this.pumpBanners(1300);
  }

  /** Plays the next waiting banner after `ms`. */
  private pumpBanners(ms: number): void {
    window.clearTimeout(this.pumpTimer);
    this.pumpTimer = window.setTimeout(() => {
      const next = this.bannerQueue.shift();
      if (next) this.forceBanner(next.text, next.bad);
    }, ms);
  }

  /** The first-play controls card: key caps (or thumb icons) with a word each. */
  showCoachKeys(items: { keys: string[]; label: string }[], ms: number): void {
    if (!$('boss-bar').hidden) return; // never over a boss fight's health bar
    const c = $('coach');
    c.replaceChildren(
      ...items.map((it) => {
        const g = document.createElement('span');
        g.className = 'coach-key';
        for (const k of it.keys) {
          const cap = document.createElement('kbd');
          cap.textContent = k;
          g.append(cap);
        }
        const l = document.createElement('small');
        l.textContent = it.label;
        g.append(l);
        return g;
      }),
    );
    c.classList.add('keys');
    c.hidden = false;
    this.coachUntil = performance.now() + ms;
  }

  showCoach(text: string, ms: number): void {
    if (!$('boss-bar').hidden) return;
    $('coach').classList.remove('keys');
    const c = $('coach');
    c.textContent = text;
    c.hidden = false;
    this.coachUntil = performance.now() + ms;
  }

  hideCoach(): void {
    $('coach').hidden = true;
    this.coachUntil = 0;
  }

  /** One-line, non-interactive notice in the feed. */
  notice(text: string, kind: 'info' | 'bad' = 'info'): void {
    const feed = $('killfeed');
    // the same line twice in a row (one astra raising two events, two checkpoints passed together) shows once
    const last = feed.lastElementChild;
    if (
      last?.textContent === text &&
      performance.now() - Number((last as HTMLElement).dataset.at ?? 0) < 2500
    )
      return;
    const row = el('div', { class: `notice${kind === 'bad' ? ' bad' : ''}`, text });
    row.dataset.at = String(performance.now());
    feed.append(row);
    while (feed.childElementCount > 4) feed.firstElementChild?.remove();
    window.setTimeout(() => row.remove(), 5000);
  }

  private hitStopUntil = 0;
  private held: { frame: Snapshot; nowMs: number } | null = null;

  // ------------------------------------------------------------ per-frame

  draw(
    frame: Snapshot,
    latest: Snapshot,
    o: Omit<DrawOptions, 'meId'>,
    net: { rtt: number } | null,
    firing: boolean,
  ): void {
    this.rememberNames(latest);
    for (const p of latest.players) this.heroIds.set(p.id, p.hr);
    // Hit-stop: a kill of yours holds the picture for a few frames, so the blow lands (the game itself never stops).
    if (performance.now() < this.hitStopUntil && this.held) {
      frame = this.held.frame;
      o = { ...o, nowMs: this.held.nowMs };
    } else this.held = { frame, nowMs: o.nowMs };
    this.renderer.draw(frame, { ...o, reduceMotion: this.settings().reduceMotion, meId: this.meId });
    const me = latest.players.find((p) => p.id === this.meId);
    // Own gunfire sound follows the local trigger (no waiting for the server), at the weapon's real rate.
    if (firing && me && me.st === 0 && latest.phase === 'playing' && o.nowMs >= this.nextFireSound) {
      const w = GAME_CONFIG.weapons[WEAPON_KINDS[me.w] ?? 'blaster'];
      const rate = me.od === 1 ? GAME_CONFIG.ult.overdrive.fireRate : 1;
      this.nextFireSound = o.nowMs + Math.max(80, (w.cooldown * 1000) / rate);
      this.sfx.play('fire');
    }
    this.updateHud(latest, me, net, o.nowMs);
  }

  /** The KNIFE button says what it does while you ride. */
  private rideLabel(kind: MountKind | null): void {
    const b = document.getElementById('btn-touch-melee');
    if (!b) return;
    b.textContent = kind ? RIDE_POWER[kind] : 'Knife';
    b.classList.toggle('ride', kind !== null);
  }

  private updateHud(
    s: Snapshot,
    me: PlayerSnapshot | undefined,
    net: { rtt: number } | null,
    nowMs: number,
  ): void {
    if (this.coachUntil && nowMs > this.coachUntil && s.phase !== 'countdown') this.hideCoach();
    $('hud-lives').textContent = `♥ ${s.lives}`;
    this.updatePowers(s, me);
    $('hud-lives').title = `${s.lives} squad lives left`;
    $('hud-score').textContent = String(s.score);
    this.updateGoal(s);
    if (me) {
      // Health: the bar drops at once, a pale "damage taken" bar follows it down.
      const hp = Math.max(0, Math.min(100, me.hp));
      this.hpLag = hp > this.hpLag ? hp : this.hpLag + (hp - this.hpLag) * 0.06;
      ($('hud-hp-fill') as HTMLElement).style.width = `${hp}%`;
      ($('hud-hp-lag') as HTMLElement).style.width = `${this.hpLag}%`;
      $('hud-hp-num').textContent = String(hp);
      const hpBar = $('hud-hp');
      hpBar.setAttribute('aria-valuenow', String(hp));
      hpBar.classList.toggle('low', hp <= 30 && me.st === 0);
      // Super meter.
      const ready = me.ul >= GAME_CONFIG.ult.max && me.st === 0;
      ($('hud-ult-fill') as HTMLElement).style.width = `${me.ul}%`;
      $('hud-ult').classList.toggle('ready', ready);
      $('btn-touch-ult').classList.toggle('ready', ready);
      if (ready && !this.ultReady) {
        this.sfx.play('powerup');
        this.notice(`${heroOf(me.hr).ultName} ready!`);
      }
      this.ultReady = ready;
      const w = GAME_CONFIG.weapons[WEAPON_KINDS[me.w] ?? 'blaster'];
      $('hud-weapon').textContent =
        me.od === 1 ? 'OVERDRIVE' : w.letter ? `${w.letter} · ${w.label}` : w.label;
      $('hud-weapon').classList.toggle('od', me.od === 1);
      const zone = [...this.renderer.level.zones].reverse().find((z) => me.x >= z.x)?.name ?? '';
      if (zone !== this.lastZone) {
        this.lastZone = zone;
        $('hud-zone').textContent = zone;
      }
      // stepping into a rest stop: say once what it is for
      const rest = this.renderer.level.rests.findIndex((r) => me.x >= r.x0 && me.x <= r.x1);
      if (rest !== this.lastRest) {
        this.lastRest = rest;
        if (rest >= 0 && me.st === 0)
          this.notice('Ashram: the sacred fire heals you. Take the astra and catch your breath.');
      }
      this.updateCombo(me, nowMs);
    }
    // Boss bar.
    const bossBar = $('boss-bar');
    if (s.boss && s.boss.hp > 0) {
      bossBar.hidden = false;
      $('boss-name').textContent =
        (s.arena && this.renderer.level.arenas[s.arena.id]?.name) || this.bossName(s.boss.k);
      const f = Math.max(0, s.boss.hp / s.boss.max);
      this.bossLag = f > this.bossLag ? f : this.bossLag + (f - this.bossLag) * 0.05;
      ($('boss-fill') as HTMLElement).style.width = `${f * 100}%`;
      ($('boss-lag') as HTMLElement).style.width = `${this.bossLag * 100}%`;
      const phases = s.boss.k === 'boss' ? 3 : 2;
      $('boss-phase').textContent = `PHASE ${s.boss.ph}/${phases}`;
      bossBar.classList.toggle('enraged', s.boss.ph >= phases);
    } else if (!s.boss) bossBar.hidden = true;
    // Arena lock.
    const ar = $('hud-arena');
    const a = s.arena ? this.renderer.level.arenas[s.arena.id] : undefined;
    if (s.arena && a && !a.boss) {
      ar.hidden = false;
      ar.textContent =
        s.arena.t !== undefined
          ? `⚠ ${a.name} · SURVIVE 0:${String(s.arena.t).padStart(2, '0')}`
          : `⚠ ${a.name} · WAVE ${s.arena.w}/${s.arena.n} · ${s.arena.left} LEFT`;
    } else ar.hidden = true;
    this.updateOverlays(s, me);

    this.frames++;
    if (nowMs - this.fpsSince >= 1000) {
      this.fps = Math.round((this.frames * 1000) / (nowMs - this.fpsSince));
      this.frames = 0;
      this.fpsSince = nowMs;
      $('hud-net').textContent = this.settings().showStats
        ? `${this.fps} fps${net ? ` · ${net.rtt} ms` : ''}`
        : '';
    }
  }

  /** Held power chip, the ASTRA button glow, and the team paramastra meter. */
  private updatePowers(s: Snapshot, me: PlayerSnapshot | undefined): void {
    // A boss astra is being called (or its orb is out): one big, plain instruction on what to do about it.
    const cast = s.enemies.find((e) => e.ra >= 0);
    const rule: BossRule | undefined =
      cast !== undefined
        ? BOSS_RULES[cast.ra]
        : s.bullets.some((b) => b.e === 1 && b.k === ORB)
          ? 'tej'
          : undefined;
    const box = document.getElementById('hud-samarpan');
    if (box) {
      box.hidden = !rule;
      const rs = me?.rs ?? 0;
      if (rule === 'samarpan')
        box.textContent =
          rs > 0
            ? `🏹 YOU ARE FIGHTING IT: ${rs} ARROWS EACH VOLLEY · STOP FIRING`
            : '🙏 SAMARPAN · LOWER YOUR WEAPONS: STOP FIRING AND IT SPARES YOU';
      // a boss's other astras speak for themselves (their tells): only Samarpan needs a word, it asks for the
      // opposite of fighting
      else if (rule) box.hidden = true;
      box.classList.toggle('resist', rule === 'samarpan' && rs > 0);
    }
    this.onStorm?.(rule === 'samarpan');
    const chip = $('hud-power');
    const kind = me && me.pw >= 0 ? POWER_KINDS[me.pw] : undefined;
    const btn = document.getElementById('btn-touch-astra');
    if (btn) {
      // On phones the button itself shows what it will fire, and how many are left.
      const label = kind && me ? `${POWER_INFO[kind].icon} ×${me.pn}` : s.bm >= 100 ? '☀ PARAM' : null;
      const fallback = this.renderer.level.faction === 'void' ? 'POWER' : 'ASTRA';
      const text = label ?? fallback;
      if (btn.textContent !== text) btn.textContent = text;
    }
    if (kind && me) {
      const info = POWER_INFO[kind];
      chip.hidden = false;
      chip.textContent = `${info.icon} ${info.name} ×${me.pn}`;
      chip.title = info.tip;
      chip.classList.toggle('void', kind === 'singularity');
    } else chip.hidden = true;
    const bar = $('hud-param');
    if (s.bm >= 0) {
      bar.hidden = false;
      ($('hud-param-fill') as HTMLElement).style.width = `${s.bm}%`;
      const ready = s.bm >= 100;
      bar.classList.toggle('ready', ready);
      $('hud-param-label').textContent = ready ? 'PARAMASTRA READY · ASTRA' : 'PARAMASTRA';
      btn?.classList.toggle('ready', Boolean(kind) || ready);
    } else {
      bar.hidden = true;
      btn?.classList.toggle('ready', Boolean(kind));
    }
  }

  private updateCombo(me: PlayerSnapshot, nowMs: number): void {
    const box = $('combo');
    if (me.cb > this.lastCombo) this.comboAt = nowMs;
    if (me.cb > this.stats.bestCombo) this.stats.bestCombo = me.cb;
    this.lastCombo = me.cb;
    if (me.cb < 3) {
      box.hidden = true;
      this.lastRank = -1;
      return;
    }
    box.hidden = false;
    $('combo-num').textContent = String(me.cb);
    const rk = me.rk;
    const rankEl = $('combo-rank');
    rankEl.textContent = rk >= 0 ? rankName(rk) : '–';
    box.style.setProperty('--rank', rk >= 0 ? (RANK_COLORS[rk] as string) : '#94a3b8');
    if (rk > this.lastRank && rk >= 0) {
      rankEl.classList.remove('pop');
      void rankEl.offsetWidth;
      rankEl.classList.add('pop');
      if (rk >= 3) this.sfx.play('powerup');
    }
    this.lastRank = rk;
    const left = Math.max(0, 1 - (nowMs - this.comboAt) / (GAME_CONFIG.combo.windowSec * 1000));
    ($('combo-fill') as HTMLElement).style.width = `${left * 100}%`;
    const mult = Math.min(GAME_CONFIG.combo.maxMultiplier, 1 + Math.floor(me.cb / 10) * 0.1);
    $('combo-mult').textContent = `×${mult.toFixed(1)} score`;
  }

  private updateOverlays(s: Snapshot, me: PlayerSnapshot | undefined): void {
    const cd = $('overlay-countdown');
    if (s.phase === 'countdown') {
      cd.hidden = false;
      const n = Math.max(1, s.cd);
      $('countdown-num').textContent = String(n);
      if (n !== this.lastCountdown) {
        this.lastCountdown = n;
        this.sfx.play('beep');
      }
    } else cd.hidden = true;

    const panel = $('down-panel');
    const down = !!me && me.st === 1 && s.phase === 'playing';
    panel.hidden = !down;
    if (down && me) {
      const friendsUp = s.players.some((p) => p.id !== this.meId && p.st === 0);
      $('down-text').textContent =
        me.dl >= 0
          ? `KNOCKED OUT — back in ${Math.max(1, me.dl)}…`
          : friendsUp
            ? 'Out of squad lives. Hang on: beating a boss brings you back!'
            : 'Mission failing…';
    }
  }
}
