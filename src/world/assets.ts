/** The cleaned art pack (public/assets/game). Paths are relative to ASSET_BASE. */
export const ASSET_BASE = `${import.meta.env.BASE_URL}assets/game/`;

const frames = (dir: string, names: string[]) => names.map((n) => `anim/${dir}/${n}.png`);
const numbered = (dir: string, prefix: string) => frames(dir, ['01', '02', '03', '04'].map((n) => `${prefix}-${n}`));

export const ASSETS = {
  images: {
    'pip-face-happy': 'pip/pip-face-01-happy.png',
    'pip-face-thinking': 'pip/pip-face-02-thinking.png',
    'pip-face-amazed': 'pip/pip-face-03-amazed.png',
    'pip-face-oops': 'pip/pip-face-04-oops.png',
    'pip-hurt': 'pip/pip-pose-01-hurt.png',
    'pip-celebrate': 'pip/pip-pose-03-celebrating.png',
    'pip-typing': 'pip/pip-pose-04-typing.png',
    'pip-front': 'pip-hires/pip-hires-01-front.png',
    'terminal-locked': 'objects/object-01-terminal-locked.png',
    'terminal-unlocked': 'objects/object-02-terminal-unlocked.png',
    'gate-closed': 'objects/object-03-stone-gate-closed.png',
    'gate-open': 'objects/object-04-stone-gate-open.png',
    plank: 'objects/object-05-wooden-plank-bridge.png',
    gem: 'pickups/pickup-01-data-gem.png',
    star: 'pickups/pickup-02-gold-star.png',
    heart: 'pickups/pickup-03-red-heart.png',
    bulb: 'pickups/pickup-04-hint-light-bulb.png',
    flag: 'pickups/pickup-05-checkpoint-flag.png',
    'chest-closed': 'pickups/pickup-06-treasure-chest-closed.png',
    'chest-open': 'pickups/pickup-07-treasure-chest-open.png',
    'boss-0': 'bosses/boss-01-beach-sand-crab.png',
    'boss-1': 'bosses/boss-02-filter-sieve-owl.png',
    'boss-2': 'bosses/boss-03-jungle-chain-gorilla.png',
    'boss-3': 'bosses/boss-04-volcano-lava-golem.png',
    'boss-4': 'bosses/boss-05-caves-crystal-doll.png',
    'boss-5': 'bosses/boss-06-summit-library-yeti.png',
    'hud-heart': 'hud-icons/hud-01-heart.png',
    'hud-star': 'hud-icons/hud-02-gold-star.png',
    'hud-gem': 'hud-icons/hud-03-data-gem.png',
    'hud-bulb': 'hud-icons/hud-04-hint-bulb.png',
    'hud-timer': 'hud-icons/hud-05-stopwatch.png',
    'hud-pause': 'hud-icons/hud-06-pause.png',
    'hud-sound-on': 'hud-icons/hud-07-sound-on.png',
    'hud-sound-off': 'hud-icons/hud-08-sound-off.png',
    'hud-map': 'hud-icons/hud-09-map.png',
    'hud-notebook': 'hud-icons/hud-10-notebook.png',
    'prop-beach-palm-tree': 'props/prop-01-beach-palm-tree.png',
    'prop-filter-magnifying-glass': 'props/prop-02-filter-magnifying-glass.png',
    'prop-jungle-vine': 'props/prop-03-jungle-vine.png',
    'prop-jungle-hanging-vines': 'props/prop-04-jungle-hanging-vines.png',
    'prop-beach-sun-starburst': 'props/prop-05-beach-sun-starburst.png',
    'prop-jungle-fern-plant': 'props/prop-06-jungle-fern-plant.png',
    'prop-caves-crystal-arch': 'props/prop-07-caves-crystal-arch.png',
    'prop-volcano-lava-rock': 'props/prop-08-volcano-lava-rock.png',
    'prop-question-signpost': 'props/prop-09-question-signpost.png',
    'prop-caves-violet-crystals': 'props/prop-10-caves-violet-crystals.png',
    'prop-summit-snow-signpost': 'props/prop-11-summit-snow-signpost.png',
    logo: 'ui-and-map/logo-query-quest.png',
    'world-map': 'ui-and-map/world-map.png',
  },
  anims: {
    'pip-idle': { frames: numbered('pip-idle', 'pip-idle'), fps: 6, loop: true },
    'pip-run': { frames: numbered('pip-run', 'pip-run'), fps: 10, loop: true },
    'pip-jump': { frames: frames('pip-jump', ['01-crouch', '02-rise', '03-fall', '04-land']), fps: 1, loop: false },
    ghost: { frames: numbered('enemy-null-ghost', 'enemy-null-ghost'), fps: 6, loop: true },
    bug: { frames: numbered('enemy-syntax-bug', 'enemy-syntax-bug'), fps: 6, loop: true },
    slime: { frames: numbered('enemy-dupe-slime', 'enemy-dupe-slime'), fps: 6, loop: true },
  },
} as const;

export type ImageKey = keyof typeof ASSETS.images;
export type AnimKey = keyof typeof ASSETS.anims;

/** Decoration props scattered on each island's ground. */
export const PROPS_BY_ISLAND: ImageKey[][] = [
  ['prop-beach-palm-tree', 'prop-beach-sun-starburst', 'prop-question-signpost'],
  ['prop-filter-magnifying-glass', 'prop-question-signpost'],
  ['prop-jungle-vine', 'prop-jungle-fern-plant', 'prop-jungle-hanging-vines'],
  ['prop-volcano-lava-rock', 'prop-question-signpost'],
  ['prop-caves-violet-crystals', 'prop-caves-crystal-arch'],
  ['prop-summit-snow-signpost'],
];

export const assetUrl = (p: string) => ASSET_BASE + p;
