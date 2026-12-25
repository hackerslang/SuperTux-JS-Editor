const fs = require('fs');
const path = require('path');

const inputPath = path.resolve(process.argv[2] || 'assets/images/tiles.strf');
const outputPath = path.resolve(process.argv[3] || 'assets/images/tiles.json');

function parseSExpression(source) {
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
      if (stack.length === 1) throw new Error('Unexpected closing parenthesis');
      stack.pop();
    } else {
      stack[stack.length - 1].push(token.startsWith('"')
        ? token.slice(1, -1).replace(/\\(["\\])/g, '$1')
        : token);
    }
  }

  if (stack.length !== 1 || root.length !== 1 || root[0][0] !== 'supertux-tiles') {
    throw new Error('Invalid supertux-tiles file');
  }
  return root[0];
}

function normalizeAtom(atom) {
  if (typeof atom !== 'string') return atom;
  if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(atom)) return Number(atom);
  return atom;
}

const parsed = parseSExpression(fs.readFileSync(inputPath, 'utf8'));
const normalized = parsed.map(value => Array.isArray(value)
  ? value
  : normalizeAtom(value));

function normalizeLists(value) {
  if (!Array.isArray(value)) return normalizeAtom(value);
  return value.map(normalizeLists);
}

const catalog = normalizeLists(normalized);

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(catalog)}\n`);
console.log(`Converted ${inputPath} to ${outputPath} (${fs.statSync(outputPath).size} bytes).`);
