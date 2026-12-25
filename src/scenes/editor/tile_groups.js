function parseSExpression(source) {
  if (Array.isArray(source)) {
    if (source[0] !== 'supertux-tiles') throw new Error('Invalid editor tileset');
    return source;
  }
  if (typeof source !== 'string') throw new TypeError('Editor tileset is missing');
  const tokens = source.match(/"(?:\\.|[^"\\])*"|;[^\r\n]*|[()]|[^\s();" ]+/g) || [];
  const root = [];
  const stack = [root];
  for (const token of tokens) {
    if (token.startsWith(';')) continue;
    if (token === '(') {
      const list = [];
      stack[stack.length - 1].push(list);
      stack.push(list);
    } else if (token === ')') {
      if (stack.length === 1) throw new Error('Unexpected closing parenthesis in editor tileset');
      stack.pop();
    } else {
      stack[stack.length - 1].push(token.startsWith('"')
        ? token.slice(1, -1).replace(/\\(["\\])/g, '$1') : token);
    }
  }
  if (stack.length !== 1 || root.length !== 1 || root[0][0] !== 'supertux-tiles') {
    throw new Error('Invalid editor tileset');
  }
  return root[0];
}

function getField(entry, name) {
  return entry.find(field => Array.isArray(field) && field[0] === name);
}

function getImageSpec(entry) {
  for (const fieldName of ['editor-images', 'images', 'image']) {
    const field = getField(entry, fieldName);
    if (!field) continue;
    const region = field.slice(1).find(value => Array.isArray(value) && value[0] === 'region');
    const path = region?.[1] || field.slice(1).flat(Infinity).find(value =>
      typeof value === 'string' && /\.(?:png|jpe?g|webp)$/i.test(value));
    if (typeof path === 'string') {
      return {
        path: `./assets/images/${path}`,
        x: region ? Number(region[2]) : 0,
        y: region ? Number(region[3]) : 0,
        width: region ? Number(region[4]) : null,
        height: region ? Number(region[5]) : null
      };
    }
  }
  return null;
}

function getIntegerList(field) {
  return field?.slice(1).flat(Infinity).map(Number).filter(Number.isSafeInteger) || [];
}

export function parseTileGroups(source) {
  if (typeof source === 'string') {
    const trimmed = source.trim();
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      source = JSON.parse(trimmed);
    }
  }
  if (typeof source === 'object' && source?.format === 'supertux-tiles') {
    return source.groups.filter(group =>
      typeof group.name === 'string' && Array.isArray(group.tiles));
  }
  const entries = parseSExpression(source);
  const tileDefinitions = new Map();
  const groupDefinitions = [];

  for (const entry of entries) {
    if (!Array.isArray(entry)) continue;
    if (entry[0] === 'tilegroup') {
      const name = getField(entry, 'name')?.flat(Infinity).at(-1);
      const ids = getIntegerList(getField(entry, 'tiles'));
      if (typeof name !== 'string' || !ids.length) {
        throw new Error('Invalid tile group in editor tileset');
      }
      groupDefinitions.push({ name, ids });
    } else if (entry[0] === 'tile') {
      const id = Number(getField(entry, 'id')?.[1]);
      if (!Number.isSafeInteger(id) || id < 1) throw new Error('Invalid tile ID in editor tileset');
      const image = getImageSpec(entry);
      tileDefinitions.set(id, {
        id,
        key: image ? `editor-strf:${image.path}` : null,
        frame: image && image.width && image.height ? `tile:${id}` : null,
        frameX: image?.x ?? 0,
        frameY: image?.y ?? 0,
        frameWidth: image?.width ?? null,
        frameHeight: image?.height ?? null,
        deprecated: getField(entry, 'deprecated')?.[1] === '#t'
      });
    } else if (entry[0] === 'tiles') {
      const width = Number(getField(entry, 'width')?.[1]);
      const height = Number(getField(entry, 'height')?.[1]);
      const ids = getIntegerList(getField(entry, 'ids'));
      const image = getImageSpec(entry);
      if (!Number.isSafeInteger(width) || width < 1 || !Number.isSafeInteger(height) ||
          height < 1 || ids.length !== width * height) {
        throw new Error('Invalid tile sheet definition in editor tileset');
      }
      ids.forEach((id, index) => {
        if (!id) return;
        tileDefinitions.set(id, {
          id,
          key: image ? `editor-strf:${image.path}` : null,
          frame: image ? `tile:${id}` : null,
          frameX: (image?.x || 0) + (index % width) * 32,
          frameY: (image?.y || 0) + Math.floor(index / width) * 32,
          frameWidth: 32,
          frameHeight: 32,
          deprecated: getField(entry, 'deprecated')?.[1] === '#t'
        });
      });
    }
  }

  if (!groupDefinitions.length) throw new Error('Editor tileset has no tile groups');
  return groupDefinitions.map(({ name, ids }) => ({
    name,
    tiles: ids.filter(id => id === 0 || !tileDefinitions.get(id)?.deprecated).map(id =>
      id === 0 ? { id, key: null, frame: null } :
        { ...(tileDefinitions.get(id) || { id, key: null, frame: null }) })
  }));
}
