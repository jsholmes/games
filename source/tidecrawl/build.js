// Concatenates src/*.js + style.css into dist/index.html (single self-contained file).
const fs=require('fs'),path=require('path');
const dir=path.join(__dirname,'src');
const files=fs.readdirSync(dir).filter(f=>f.endsWith('.js')).sort();
const js=files.map(f=>'// ---- '+f+' ----\n'+fs.readFileSync(path.join(dir,f),'utf8')).join('\n');
const css=fs.readFileSync(path.join(dir,'style.css'),'utf8');
let html=fs.readFileSync(path.join(dir,'template.html'),'utf8');
// The family's shared player picker and online saves (see family/README.md), inlined so the game stays one file.
const fam=fs.readFileSync(path.join(__dirname,'../../family/family.js'),'utf8').replace(/<\/script/gi,'<\\/script');
if(js.includes('</script')||fam.includes('</script'))throw new Error('script close tag inside JS');
if(!html.includes('/*FAMILY*/'))throw new Error('template.html has no /*FAMILY*/ spot');
html=html.replace('/*FAMILY*/',()=>fam).replace('/*CSS*/',()=>css).replace('/*JS*/',()=>'(function(){\n'+js+'\n})();');
fs.mkdirSync(path.join(__dirname,'dist'),{recursive:true});
fs.writeFileSync(path.join(__dirname,'dist/index.html'),html);
fs.writeFileSync('/tmp/tidecrawl-check.js','(function(){\n'+js+'\n})();');
console.log('built dist/index.html',html.length,'bytes from',files.length,'modules');
