// Default editor appearances use the actions and frame timing from SuperTux's sprites.
export const creaturePreviews = {
  snowball: ['snowball/snowball', 'left'],
  smartball: ['snowball/smart-snowball', 'left'],
  captainsnowball: ['snowball/captain-snowball', 'left'],
  bouncingsnowball: ['bouncing_snowball/bouncing_snowball', 'left'],
  flyingsnowball: ['flying_snowball/flying_snowball', 'left'],
  kamikazesnowball: ['snowball/kamikaze-snowball', 'left'],
  snowman: ['snowman/snowman', 'left'],
  spiky: ['spiky/spiky', 'left'],
  sspiky: ['spiky/sleepingspiky', 'sleeping-left'],
  jumpy: ['jumpy/snowjumpy', 'left-up'],
  mriceblock: ['iceblock/iceblock', 'left'],
  smartblock: ['iceblock/smart_block', 'left'],
  crystallo: ['crystallo/crystallo', 'left'],
  scrystallo: ['crystallo/crystallo', 'sleeping-left'],
  rcrystallo: ['crystallo/crystallo', 'roof-left'],
  crusher: ['crusher/krush_ice', 'idle'],
  stalactite: ['stalactite/stalactite_ice', 'default'],
  'fish-harmless': ['fish/ice/goldfish', 'swim-left'],
  'fish-swimming': ['fish/ice/bluefish', 'swim-left'],
  'fish-chasing': ['fish/ice/greenfish', 'swim-left'],
  'fish-jumping': ['fish/forest/jumpfish', 'default'],
  viciousivy: ['vicious_ivy/vicious_ivy', 'left'],
  walkingleaf: ['walkingleaf/walkingleaf', 'left'],
  leafshot: ['leafshot/leafshot', 'left'],
  mrtree: ['mr_tree/mr_tree', 'left'],
  stumpy: ['mr_tree/stumpy', 'left'],
  igel: ['igel/igel', 'left'],
  snail: ['snail/snail', 'left'],
  owl: ['owl/owl', 'carry-left'],
  mole: ['mole/mole', 'idle'],
  zeekling: ['zeekling/zeekling', 'left'],
  corrupted_granito: ['granito/corrupted/corrupted_granito', 'standing-left'],
  corrupted_granito_big: ['granito/corrupted/big/rock_mine', 'idle-left'],
  darttrap: ['darttrap/granito/darttrap_granito', 'idle-left'],
  root_sapling: ['mole/corrupted/root_sapling', 'idle'],
  ghoul: ['ghoul/ghoul', 'left'],
  mrbomb: ['mr_bomb/mr_bomb', 'left'],
  goldbomb: ['gold_bomb/gold_bomb', 'left'],
  haywire: ['haywire/haywire', 'left'],
  'dive-mine': ['dive_mine/dive_mine', 'left'],
  short_fuse: ['short_fuse/short_fuse', 'left'],
  skydive: ['skydive/skydive', 'default'],
  flame: ['flame/flame', 'default'],
  willowisp: ['willowisp/willowisp', 'default'],
  walking_candle: ['mr_candle/mr-candle', 'left'],
  livefire: ['livefire/livefire', 'left'],
  livefire_asleep: ['livefire/livefire', 'sleeping-left'],
  livefire_dormant: ['livefire/livefire', 'sleeping-left'],
  toad: ['toad/toad', 'idle-left'],
  tarantula: ['tarantula/tarantula', 'idle'],
  totem: ['totem/totem', 'walking-left'],
  yeti: ['yeti/yeti', 'stand-left'],
  ghosttree: ['ghosttree/ghosttree', 'idle']
};

export function preloadCreatureSprites(scene) {
  for (const path of new Set(Object.values(creaturePreviews).map(([path]) => path))) {
    scene.load.text(`editor-sprite:${path}`, `./assets/images/creatures/${path}.sprite`);
  }
}

export function parseSpriteAction(source, name) {
  if (typeof source !== 'string') throw new Error('Sprite definition is missing');
  const tokens = source.match(/;[^\n]*|"(?:\\.|[^"\\])*"|[()]|[^\s();" ]+/g) || [];
  const root = [];
  const stack = [root];
  for (const token of tokens) {
    if (token.startsWith(';')) continue;
    if (token === '(') {
      const list = [];
      stack[stack.length - 1].push(list);
      stack.push(list);
    } else if (token === ')') {
      if (stack.length === 1) throw new Error('Invalid sprite definition');
      stack.pop();
    } else {
      stack[stack.length - 1].push(token.startsWith('"') ? JSON.parse(token) : token);
    }
  }
  if (stack.length !== 1 || root.length !== 1 || root[0][0] !== 'supertux-sprite') {
    throw new Error('Invalid sprite definition');
  }
  const actions = root[0].filter(item => Array.isArray(item) && item[0] === 'action');
  const field = (action, key) => action.find(item => Array.isArray(item) && item[0] === key);
  const resolve = (actionName, seen = new Set()) => {
    if (seen.has(actionName)) throw new Error(`Circular sprite action: ${actionName}`);
    seen.add(actionName);
    const action = actions.find(item => field(item, 'name')?.[1] === actionName);
    if (!action) throw new Error(`Sprite action not found: ${actionName}`);
    const mirror = field(action, 'mirror-action');
    const flip = field(action, 'flip-action');
    const clone = field(action, 'clone-action');
    const inherited = mirror || flip || clone;
    const base = inherited ? resolve(inherited[1], seen) : {};
    const hitbox = field(action, 'hitbox');
    const images = field(action, 'images');
    const fps = field(action, 'fps');
    const result = {
      images: images ? images.slice(1) : base.images,
      fps: fps ? Number(fps[1]) : (base.fps || 10),
      offsetX: hitbox ? Number(hitbox[1]) : (base.offsetX || 0),
      offsetY: hitbox ? Number(hitbox[2]) : (base.offsetY || 0),
      flipX: mirror ? !base.flipX : !!base.flipX,
      flipY: flip ? !base.flipY : !!base.flipY
    };
    if (!result.images?.length || !Number.isFinite(result.fps) || result.fps <= 0 ||
        !Number.isFinite(result.offsetX) || !Number.isFinite(result.offsetY)) {
      throw new Error(`Invalid sprite action: ${actionName}`);
    }
    return result;
  };
  return resolve(name);
}
