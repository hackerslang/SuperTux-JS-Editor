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
        const icon = object.find(field => Array.isArray(field) && field[0] === 'icon')?.[1];
        return {
          id,
          key: typeof icon === 'string' ? `editor-object:${id}` : null,
          previewPath: typeof icon === 'string' ? `./assets/${icon}` : null
        };
      });
      if (typeof label !== 'string' || !objects.length) throw new Error('Invalid object group');
      return { name: label, collection: label === 'Enemies' || label === 'Bosses' ? 'creatures' : 'objects', tiles: objects };
    });
}
