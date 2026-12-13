import Phaser from 'phaser';
import type { DifficultyRules } from '../game/difficulty';
import { ASSETS, PROPS_BY_ISLAND, assetUrl, type AnimKey } from './assets';
import type { Bus, ToGame } from './bus';
import { PALETTES, drawBlock, drawGhost, drawGround, drawParallax, topY } from './draw';
import { GRAVITY, JUMP_V, RUN_V, TILE, WORLD_H_TILES } from './physics';
import { shouldJump, startRun, step, type RunEvent, type RunState } from './playerRules';
import type { StageDef } from './stages';

export interface StageData {
  stage: StageDef;
  rules: DifficultyRules;
  solved: string[];
  bus: Bus;
}

type Sprite = Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;

/** Everything a terminal's blocker needs to open. */
interface Opener {
  open: (animate: boolean) => void;
  opened: boolean;
}

const frameKey = (anim: AnimKey, i: number) => `${anim}-${i}`;
const USE_RANGE = TILE * 1.4;

export class StageScene extends Phaser.Scene {
  private d!: StageData;
  private run!: RunState;
  private player!: Sprite;
  private solids!: Phaser.Physics.Arcade.StaticGroup;
  private enemies!: Phaser.Physics.Arcade.Group;
  private keys!: Record<'left' | 'right' | 'a' | 'd' | 'up' | 'w' | 'space' | 'e' | 'enter', Phaser.Input.Keyboard.Key>;
  private touch = { left: false, right: false, jump: false, use: false };
  private touchUsePrev = false;
  private touchJumpPrev = false;
  private openers = new Map<string, Opener>();
  private terminals: { levelId: string; x: number; img: Phaser.GameObjects.Image }[] = [];
  private prompt!: Phaser.GameObjects.Text;
  private paused = false;
  private exited = false;
  private landedAt = 0;
  private lastGroundAt = 0;
  private lastJumpPressAt = -1e9;
  private wasOnGround = true;
  private offBus: (() => void)[] = [];

  constructor() {
    super('stage');
  }

  init(d: StageData) {
    this.d = d;
    this.run = startRun(d.rules, d.stage.checkpoints[0] ?? 1);
    this.openers.clear();
    this.terminals = [];
    this.exited = false;
    this.paused = false;
  }

  preload() {
    for (const [k, p] of Object.entries(ASSETS.images)) this.load.image(k, assetUrl(p));
    for (const [k, a] of Object.entries(ASSETS.anims)) a.frames.forEach((p, i) => this.load.image(frameKey(k as AnimKey, i), assetUrl(p)));
  }

  create() {
    const { stage } = this.d;
    const worldW = stage.width * TILE;
    const worldH = WORLD_H_TILES * TILE;
    this.physics.world.setBounds(0, 0, worldW, worldH + TILE * 4);
    this.physics.world.checkCollision.down = false;
    this.physics.world.gravity.y = GRAVITY;

    for (const [k, a] of Object.entries(ASSETS.anims)) {
      if (this.anims.exists(k)) continue;
      this.anims.create({ key: k, frames: a.frames.map((_, i) => ({ key: frameKey(k as AnimKey, i) })), frameRate: a.fps, repeat: a.loop ? -1 : 0 });
    }

    drawParallax(this, stage.island, worldW);
    drawGround(this, stage);
    this.solids = this.physics.add.staticGroup();
    for (const b of stage.ground) this.solid(b.x * TILE, topY(b.h), b.w * TILE, worldH - topY(b.h) + TILE);
    this.placeProps();

    this.enemies = this.physics.add.group();
    for (const e of stage.enemies) this.spawnEnemy(e.kind, e.x, e.y, e.range);

    for (const p of stage.pickups) {
      const img = this.add.image(p.x * TILE + TILE / 2, topY(p.y) + TILE / 2, p.kind).setDepth(4);
      fitHeight(img, TILE * (p.kind === 'gem' ? 0.6 : 0.75));
      this.tweens.add({ targets: img, y: img.y - 6, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
      img.setData('kind', p.kind);
      img.setName('pickup');
    }

    for (const cx of stage.checkpoints.slice(1)) {
      const flag = this.add.image(cx * TILE + TILE / 2, topY(groundHeightAt(stage, cx)), 'flag').setOrigin(0.5, 1);
      fitHeight(flag, TILE * 1.4);
      flag.setData('x', cx).setName('checkpoint').setAlpha(0.6);
    }

    for (const t of stage.terminals) this.buildTerminal(t);

    const exitH = groundHeightAt(stage, stage.exitX);
    const chest = this.add.image(stage.exitX * TILE + TILE / 2, topY(exitH), 'chest-closed').setOrigin(0.5, 1).setName('exit');
    fitHeight(chest, TILE * 1.2);

    // Player
    const sx = this.run.checkpointX * TILE + TILE / 2;
    this.player = this.physics.add.sprite(sx, topY(groundHeightAt(stage, this.run.checkpointX)) - 40, frameKey('pip-idle', 0)) as Sprite;
    fitHeight(this.player, TILE * 1.35);
    const pb = this.player.body;
    pb.setSize(this.player.width * 0.55, this.player.height * 0.85).setOffset(this.player.width * 0.22, this.player.height * 0.12);
    pb.setMaxVelocityY(1100);
    this.player.setDepth(10);
    this.player.play('pip-idle');

    this.physics.add.collider(this.player, this.solids);
    this.physics.add.collider(this.enemies, this.solids);
    this.physics.add.overlap(this.player, this.enemies, (_p, e) => this.touchEnemy(e as Sprite));

    this.prompt = this.add
      .text(0, 0, 'E', { fontFamily: 'system-ui, sans-serif', fontSize: '20px', fontStyle: 'bold', color: '#1E2A4A', backgroundColor: '#FFC93C', padding: { x: 8, y: 3 } })
      .setOrigin(0.5)
      .setDepth(20)
      .setVisible(false);

    const kb = this.input.keyboard!;
    this.keys = kb.addKeys({ left: 'LEFT', right: 'RIGHT', a: 'A', d: 'D', up: 'UP', w: 'W', space: 'SPACE', e: 'E', enter: 'ENTER' }) as StageScene['keys'];

    const cam = this.cameras.main;
    cam.setBounds(0, 0, worldW, worldH);
    cam.startFollow(this.player, true, 0.12, 0.12);
    cam.setDeadzone(this.scale.width * 0.2, this.scale.height * 0.3);

    this.listen();
    this.emitRun();
    this.d.bus.emit({ t: 'ready' });
    const unhook = () => {
      this.offBus.forEach((f) => f());
      this.offBus = [];
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, unhook);
    this.events.once(Phaser.Scenes.Events.DESTROY, unhook);
  }

  private listen() {
    const { bus } = this.d;
    const onSolved = (e: Extract<ToGame, { t: 'solved' }>) => this.solve(e.levelId, true);
    const onPause = (e: Extract<ToGame, { t: 'pause' }>) => this.setPaused(e.paused);
    const onInput = (e: Extract<ToGame, { t: 'input' }>) => {
      this.touch = { left: e.left, right: e.right, jump: e.jump, use: e.use };
    };
    bus.on('solved', onSolved);
    bus.on('pause', onPause);
    bus.on('input', onInput);
    this.offBus.push(
      () => bus.off('solved', onSolved),
      () => bus.off('pause', onPause),
      () => bus.off('input', onInput),
    );
  }

  /** Pausing also hands the keyboard back to the page so the SQL editor can be typed in. */
  private setPaused(paused: boolean) {
    this.paused = paused;
    const kb = this.input.keyboard!;
    if (paused) {
      this.physics.pause();
      kb.disableGlobalCapture();
      kb.enabled = false;
      kb.resetKeys();
    } else {
      this.physics.resume();
      kb.enabled = true;
      kb.enableGlobalCapture();
    }
    this.touch = { left: false, right: false, jump: false, use: false };
  }

  isPaused() {
    return this.paused;
  }

  private solid(x: number, y: number, w: number, h: number) {
    const z = this.add.zone(x + w / 2, y + h / 2, w, h);
    this.solids.add(z);
    return z;
  }

  private placeProps() {
    const { stage } = this.d;
    const keys = PROPS_BY_ISLAND[stage.island];
    let n = 0;
    for (const b of stage.ground) {
      if (b.w < 5) continue;
      const k = keys[n++ % keys.length];
      const img = this.add.image((b.x + b.w - 1.5) * TILE, topY(b.h) + 4, k).setOrigin(0.5, 1).setDepth(-3);
      fitHeight(img, TILE * (k.includes('palm') || k.includes('arch') ? 2.6 : 1.5));
    }
  }

  private spawnEnemy(kind: 'ghost' | 'bug' | 'slime', x: number, y: number, range: number) {
    const e = this.enemies.create(x * TILE + TILE / 2, topY(y) - TILE / 2, frameKey(kind, 0)) as Sprite;
    fitHeight(e, TILE * (kind === 'ghost' ? 0.95 : 0.8));
    e.play(kind);
    const floating = kind === 'ghost';
    e.body.setAllowGravity(!floating);
    if (floating) e.y = topY(y) - TILE * 0.9;
    const speed = RUN_V * 0.4 * this.d.rules.enemySpeed;
    e.setData({ minX: x * TILE + TILE / 2, maxX: (x + range) * TILE + TILE / 2, speed });
    e.setVelocityX(-speed);
    e.setFlipX(false);
    return e;
  }

  private buildTerminal(t: StageDef['terminals'][number]) {
    const { stage } = this.d;
    const pal = PALETTES[stage.island];
    const h = groundHeightAt(stage, t.x);
    const img = this.add.image(t.x * TILE + TILE / 2, topY(h), 'terminal-locked').setOrigin(0.5, 1).setDepth(2);
    fitHeight(img, TILE * 1.5);
    this.terminals.push({ levelId: t.levelId, x: img.x, img });
    const b = t.blocker;
    let open: (animate: boolean) => void;

    switch (b.type) {
      case 'ghost-platforms': {
        const parts = b.platforms.map((p) => {
          const g = drawGhost(this, p.x * TILE, topY(p.y), p.w * TILE).setAlpha(0.35);
          const z = this.solid(p.x * TILE, topY(p.y), p.w * TILE, TILE * 0.5);
          (z.body as Phaser.Physics.Arcade.StaticBody).enable = false;
          return { g, z };
        });
        open = (animate) =>
          parts.forEach(({ g, z }) => {
            (z.body as Phaser.Physics.Arcade.StaticBody).enable = true;
            if (animate) this.tweens.add({ targets: g, alpha: 1, duration: 500 });
            else g.setAlpha(1);
          });
        break;
      }
      case 'gap': {
        const gh = groundHeightAt(stage, b.x - 1);
        const plank = this.add.image(b.x * TILE + (b.w * TILE) / 2, topY(gh) + 6, 'plank').setOrigin(0.5, 0.35).setDepth(-2);
        plank.setDisplaySize(b.w * TILE + TILE, TILE * 1.4).setVisible(false);
        const z = this.solid(b.x * TILE, topY(gh), b.w * TILE, TILE * 0.4);
        (z.body as Phaser.Physics.Arcade.StaticBody).enable = false;
        open = (animate) => {
          (z.body as Phaser.Physics.Arcade.StaticBody).enable = true;
          plank.setVisible(true);
          if (animate) {
            plank.setScale(plank.scaleX, 0.01);
            this.tweens.add({ targets: plank, scaleY: (TILE * 1.4) / plank.height, duration: 450, ease: 'Back.out' });
          }
        };
        break;
      }
      case 'ledge': {
        // A block rises next to the high ledge so Pip can climb in two jumps.
        const base = groundHeightAt(stage, b.x - 1);
        const g = this.add.graphics().setDepth(-4);
        drawBlock(g, 0, 0, TILE * 2, TILE * 3, pal);
        const restY = topY(base);
        const upY = topY(base + 2);
        g.setPosition((b.x - 2) * TILE, restY);
        const z = this.solid((b.x - 2) * TILE, upY, TILE * 2, TILE * 2);
        (z.body as Phaser.Physics.Arcade.StaticBody).enable = false;
        open = (animate) => {
          (z.body as Phaser.Physics.Arcade.StaticBody).enable = true;
          if (animate) this.tweens.add({ targets: g, y: upY, duration: 600, ease: 'Back.out' });
          else g.y = upY;
        };
        break;
      }
      case 'enemy-wall': {
        const gh = groundHeightAt(stage, b.x);
        const sprites = Array.from({ length: b.count }, (_, i) => {
          const s = this.add.sprite((b.x + 0.5) * TILE, topY(gh) - i * TILE * 0.75, frameKey('bug', 0)).setOrigin(0.5, 1).setDepth(3);
          fitHeight(s, TILE * 0.85);
          s.play('bug');
          return s;
        });
        const z = this.solid(b.x * TILE, topY(gh + 6), TILE, TILE * 6);
        open = (animate) => {
          z.destroy();
          sprites.forEach((s, i) =>
            animate ? this.tweens.add({ targets: s, scale: 0, angle: 180, delay: i * 90, duration: 300, onComplete: () => s.destroy() }) : s.destroy(),
          );
        };
        break;
      }
      case 'gate': {
        const gh = groundHeightAt(stage, b.x);
        const gate = this.add.image((b.x + 0.5) * TILE, topY(gh), 'gate-closed').setOrigin(0.5, 1).setDepth(3);
        fitHeight(gate, TILE * 2.6);
        const z = this.solid(b.x * TILE, topY(gh + 6), TILE, TILE * 6);
        open = (animate) => {
          z.destroy();
          gate.setTexture('gate-open');
          fitHeight(gate, TILE * 2.6);
          if (animate) this.cameras.main.shake(180, 0.004);
        };
        break;
      }
    }
    const opener: Opener = { opened: false, open };
    this.openers.set(t.levelId, opener);
    if (this.d.solved.includes(t.levelId)) this.solve(t.levelId, false);
  }

  private solve(levelId: string, animate: boolean) {
    const o = this.openers.get(levelId);
    if (!o || o.opened) return;
    o.opened = true;
    o.open(animate);
    const t = this.terminals.find((x) => x.levelId === levelId);
    if (t) {
      t.img.setTexture('terminal-unlocked');
      fitHeight(t.img, TILE * 1.5);
    }
  }

  private apply(e: RunEvent) {
    const r = step(this.run, e, this.d.rules);
    this.run = r.s;
    if (r.respawn) this.respawn();
    this.emitRun();
  }

  private emitRun() {
    this.d.bus.emit({ t: 'run', state: this.run });
  }

  private respawn() {
    const cx = this.run.checkpointX;
    this.player.body.reset(cx * TILE + TILE / 2, topY(groundHeightAt(this.d.stage, cx)) - 40);
    this.cameras.main.flash(200, 255, 255, 255);
  }

  private touchEnemy(e: Sprite) {
    if (!e.active) return;
    const p = this.player;
    const falling = p.body.velocity.y > 50;
    if (falling && p.body.bottom <= e.body.center.y + 6) {
      e.disableBody(true, false);
      this.tweens.add({ targets: e, scaleY: 0.1, alpha: 0, duration: 220, onComplete: () => e.destroy() });
      p.setVelocityY(-JUMP_V * 0.6);
      return;
    }
    const now = this.time.now;
    if (now < this.run.invulnerableUntil) return;
    this.apply({ t: 'hit', now });
    p.setVelocity(p.x < e.x ? -260 : 260, -320);
  }

  update(time: number) {
    if (this.paused || !this.player) return;
    const p = this.player;
    const k = this.keys;
    const left = k.left.isDown || k.a.isDown || this.touch.left;
    const right = k.right.isDown || k.d.isDown || this.touch.right;
    const jumpPressed =
      Phaser.Input.Keyboard.JustDown(k.up) || Phaser.Input.Keyboard.JustDown(k.w) || Phaser.Input.Keyboard.JustDown(k.space) || (this.touch.jump && !this.touchJumpPrev);
    const usePressed = Phaser.Input.Keyboard.JustDown(k.e) || Phaser.Input.Keyboard.JustDown(k.enter) || (this.touch.use && !this.touchUsePrev);
    this.touchJumpPrev = this.touch.jump;
    this.touchUsePrev = this.touch.use;

    const onGround = p.body.blocked.down || p.body.touching.down;
    if (onGround && !this.wasOnGround) this.landedAt = time;
    this.wasOnGround = onGround;

    p.setVelocityX(left === right ? 0 : left ? -RUN_V : RUN_V);
    if (left !== right) p.setFlipX(left);
    if (onGround) this.lastGroundAt = time;
    if (jumpPressed) this.lastJumpPressAt = time;
    if (p.body.velocity.y >= 0 && shouldJump({ now: time, lastGroundAt: this.lastGroundAt, lastJumpPressAt: this.lastJumpPressAt })) {
      p.setVelocityY(-JUMP_V);
      this.lastJumpPressAt = -1e9;
      this.lastGroundAt = -1e9;
    }

    // Animation
    if (!onGround) {
      p.anims.stop();
      p.setTexture(frameKey('pip-jump', p.body.velocity.y < 0 ? 1 : 2));
    } else if (time - this.landedAt < 120) {
      p.anims.stop();
      p.setTexture(frameKey('pip-jump', 3));
    } else if (left !== right) {
      if (p.anims.currentAnim?.key !== 'pip-run' || !p.anims.isPlaying) p.play('pip-run');
    } else if (p.anims.currentAnim?.key !== 'pip-idle' || !p.anims.isPlaying) p.play('pip-idle');

    // Blink while invulnerable
    p.setAlpha(time < this.run.invulnerableUntil ? (Math.floor(time / 80) % 2 ? 0.35 : 1) : 1);

    // Fell off the world
    if (p.y > WORLD_H_TILES * TILE + TILE) this.apply({ t: 'fall', now: time });

    // Enemies patrol
    for (const obj of this.enemies.getChildren()) {
      const e = obj as Sprite;
      if (!e.active) continue;
      const { minX, maxX, speed } = e.data.values as { minX: number; maxX: number; speed: number };
      if (e.x <= minX) e.setVelocityX(speed);
      else if (e.x >= maxX) e.setVelocityX(-speed);
      else if (e.body.velocity.x === 0) e.setVelocityX(-speed);
      e.setFlipX(e.body.velocity.x > 0);
    }

    // Pickups, checkpoints, exit
    for (const obj of this.children.list) {
      if (!(obj instanceof Phaser.GameObjects.Image) || !obj.active) continue;
      const near = Math.abs(obj.x - p.x) < TILE * 0.7 && Math.abs(obj.y - p.y) < TILE * 1.2;
      if (obj.name === 'pickup' && near) {
        this.apply({ t: 'pickup', kind: obj.getData('kind') });
        obj.destroy();
      } else if (obj.name === 'checkpoint' && obj.alpha < 1 && Math.abs(obj.x - p.x) < TILE) {
        obj.setAlpha(1);
        this.apply({ t: 'checkpoint', x: obj.getData('x') });
      } else if (obj.name === 'exit' && !this.exited && Math.abs(obj.x - p.x) < TILE) {
        this.exited = true;
        obj.setTexture('chest-open');
        this.d.bus.emit({ t: 'exit' });
      }
    }

    // Terminals
    const t = this.terminals.find((x) => Math.abs(x.x - p.x) < USE_RANGE && !this.openers.get(x.levelId)?.opened);
    this.prompt.setVisible(!!t);
    if (t) {
      this.prompt.setPosition(t.x, t.img.y - t.img.displayHeight - 18);
      if (usePressed) {
        this.setPaused(true);
        this.d.bus.emit({ t: 'terminal', levelId: t.levelId });
      }
    }
  }
}

/** Scale a game object so it is `h` pixels tall, keeping its proportions. */
function fitHeight(o: Phaser.GameObjects.Components.Transform & { height: number }, h: number) {
  o.setScale(h / o.height);
}

/** Height of the ground block under tile column x (0 when over a gap). */
export function groundHeightAt(stage: StageDef, x: number): number {
  const b = stage.ground.find((g) => x >= g.x && x < g.x + g.w);
  return b ? b.h : 0;
}
