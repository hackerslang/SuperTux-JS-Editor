export const objectPreviews = {
  snowball: './assets/images/creatures/snowball/snowball-1.png',
  smartball: './assets/images/creatures/snowball/smartball-1.png',
  captainsnowball: './assets/images/creatures/captain_snowball/captain_left-1.png',
  bouncingsnowball: './assets/images/creatures/bouncing_snowball/bs1.png',
  flyingsnowball: './assets/images/creatures/flying_snowball/left-0.png',
  spiky: './assets/images/creatures/spiky/spiky-1.png',
  sspiky: './assets/images/creatures/spiky/spiky_sleep-0.png',
  jumpy: './assets/images/creatures/jumpy/left-down.png',
  mriceblock: './assets/images/creatures/mr_iceblock/iceblock-1.png',
  mrbomb: './assets/images/creatures/mr_bomb/bomb1.png',
  ghoul: './assets/images/creatures/ghoul/g1.png',
  bonusblock: './assets/images/objects/blocks/full-0.png',
  infoblock: './assets/images/level/blocks/infoblock-0.png',
  brick: './assets/images/level/blocks/brick.png',
  spawnpoint: './assets/images/editor/spawnpoint.png',
  powerup: './assets/images/editor/powerup.png',
  platform: './assets/images/editor/flyingplatform.png',
  fallblock: './assets/images/editor/fallplatform.png',
  hurting_platform: './assets/images/editor/hurtplatform.png',
  circleplatform: './assets/images/editor/circeplatform.png',
  'bicycle-platform': './assets/images/editor/bicycleplatform.png',
  'pneumatic-platform': './assets/images/editor/pneumaticplatform.png',
  scriptedobject: './assets/images/editor/scriptedobject.png',
  decal: './assets/images/editor/decal.png',
  climbable: './assets/images/editor/climbable.png',
  secretarea: './assets/images/editor/secretarea.png',
  scripttrigger: './assets/images/editor/scripttrigger.png',
  sequencetrigger: './assets/images/editor/sequencetrigger.png',
  invisible_wall: './assets/images/editor/invisible_wall.png',
  wind: './assets/images/editor/wind.png',
  ambient_sound: './assets/images/editor/ambientsound.png',
  'particle-zone': './assets/images/editor/particle_zone.png',
  'text-area': './assets/images/editor/textarray.png',
  'editor-comment': './assets/images/editor/editor-comment.png',
  yeti_stalactite: './assets/images/editor/stalactite_ice_yeti.png'
};

export function parseObjectGroups(source) {
  if (typeof source !== 'string') throw new TypeError('Editor object catalog is missing');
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
      if (stack.length === 1) throw new Error('Unexpected closing parenthesis in object catalog');
      stack.pop();
    } else {
      stack[stack.length - 1].push(token.startsWith('"') ? JSON.parse(token) : token);
    }
  }
  if (stack.length !== 1 || root.length !== 1 || root[0][0] !== 'supertux-objectinfo') {
    throw new Error('Invalid editor object catalog');
  }
  return root[0].filter(entry => Array.isArray(entry) && entry[0] === 'objectgroup' &&
    entry.some(field => Array.isArray(field) && field[0] === 'worldmap' && field[1] === '#f'))
    .map(group => {
      const name = group.find(field => Array.isArray(field) && field[0] === 'name');
      const label = name?.flat(Infinity).at(-1);
      const objects = group.filter(field => Array.isArray(field) && field[0] === 'object').map(object => {
        const id = object.find(field => Array.isArray(field) && field[0] === 'class')?.[1];
        if (typeof id !== 'string') throw new Error('Object catalog entry has no class');
        return { id, key: objectPreviews[id] ? `editor-object:${id}` : null };
      });
      if (typeof label !== 'string' || !objects.length) throw new Error('Invalid object group');
      return { name: label, tiles: objects };
    });
}
