/* Vérifie qu'aucun module de js/ n'a de dépendance circulaire (imports statiques relatifs).
   Usage : node outils/tests/check_cycles.js [dossier js]   -> code de sortie 1 si un cycle est trouvé.
   Affiche aussi le graphe des imports (module -> modules importés). Aucune dépendance npm. */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '../../js'));

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? files(p) : e.name.endsWith('.js') ? [p] : [];
  });
}

/* imports statiques : import ... from '...';  import '...';  export ... from '...' */
function deps(file) {
  const src = fs.readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
  const re = /(?:^|[;\n}])\s*(?:import|export)\s*(?:[\w*{}\s,$]+?\s*from\s*)?['"](\.{1,2}\/[^'"]+)['"]/g;
  const out = [];
  for (let m; (m = re.exec(src));) out.push(path.resolve(path.dirname(file), m[1]));
  return out;
}

const all = files(ROOT).filter(f => !f.includes(path.sep + 'vendor' + path.sep));
const graph = new Map(all.map(f => [f, deps(f)]));
const rel = f => path.relative(ROOT, f);
let missing = 0;
for (const [f, d] of graph) for (const x of d) if (!fs.existsSync(x)) { console.log(`import introuvable : ${rel(f)} -> ${rel(x)}`); missing++; }

const state = new Map(), cycles = [];
function visit(f, stack) {
  state.set(f, 1); stack.push(f);
  for (const x of graph.get(f) || []) {
    if (state.get(x) === 1) cycles.push(stack.slice(stack.indexOf(x)).concat(x).map(rel).join(' -> '));
    else if (!state.get(x) && graph.has(x)) visit(x, stack);
  }
  stack.pop(); state.set(f, 2);
}
for (const f of graph.keys()) if (!state.get(f)) visit(f, []);

for (const [f, d] of [...graph].sort()) console.log(`${rel(f)}  ->  ${d.map(rel).join(', ') || '(aucun)'}`);
console.log(`\n${graph.size} modules, ${cycles.length} cycle(s), ${missing} import(s) introuvable(s)`);
for (const c of cycles) console.log('CYCLE : ' + c);
process.exit(cycles.length || missing ? 1 : 0);
