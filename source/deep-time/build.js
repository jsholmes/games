// Concatenates src/css/*.css and src/js/*.js into the single deliverable dist/index.html.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = __dirname, src = path.join(root, 'src');
const list = (d, ext) => fs.readdirSync(path.join(src, d)).filter(f => f.endsWith(ext)).sort();
const css = list('css', '.css').map(f => fs.readFileSync(path.join(src, 'css', f), 'utf8')).join('\n');
let js = '', ok = true;
for (const f of list('js', '.js')) {
  const code = fs.readFileSync(path.join(src, 'js', f), 'utf8');
  try { new vm.Script('(function(THREE){' + code + '\n})', { filename: f }); }
  catch (e) { ok = false; console.error('SYNTAX ' + f + ': ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')); }
  js += '\n// ---- ' + f + ' ----\n' + code + '\n';
}
if (!ok) process.exit(1);
// narration: the script is data (narration.json); recordings are looked for in dist/audio/<id>.mp3 at build time,
// because a page that asks for a missing file gets an error in the browser console. Re-run the build after adding recordings.
const narr = JSON.parse(fs.readFileSync(path.join(root, 'narration.json'), 'utf8'));
const adir = path.join(root, 'dist', 'audio');
const have = fs.existsSync(adir) ? narr.map(l => l.id).filter(id => fs.existsSync(path.join(adir, id + '.mp3'))) : [];
js = '\nconst NARR_LINES = ' + JSON.stringify(narr) + ';\nconst NARR_HAVE = ' + JSON.stringify(have) + ';\n' + js;
console.log('narration: ' + narr.length + ' lines, ' + have.length + ' recordings found in dist/audio');
let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
// the family's shared player picker and online saves (see family/README.md), inlined so the game stays one file
const fam = fs.readFileSync(path.join(root, '../../family/family.js'), 'utf8').replace(/<\/script/gi, '<\\/script');
if (js.includes('</script')) { console.error('script close tag inside JS'); process.exit(1); }
if (!html.includes('/*__FAMILY__*/')) { console.error('src/index.html has no /*__FAMILY__*/ spot'); process.exit(1); }
html = html.replace('/*__FAMILY__*/', () => fam).replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js);
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'index.html'), html);
console.log('built dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
