// Concatenates src/*.js + style.css into dist/index.html (single self-contained file).
const fs=require('fs'),path=require('path');
const dir=path.join(__dirname,'src');
const files=fs.readdirSync(dir).filter(f=>f.endsWith('.js')).sort();
const js=files.map(f=>'// ---- '+f+' ----\n'+fs.readFileSync(path.join(dir,f),'utf8')).join('\n');
const css=fs.readFileSync(path.join(dir,'style.css'),'utf8');
let html=fs.readFileSync(path.join(dir,'template.html'),'utf8');
if(js.includes('</script'))throw new Error('script close tag inside JS');
html=html.replace('/*CSS*/',()=>css).replace('/*JS*/',()=>'(function(){\n'+js+'\n})();');
fs.mkdirSync(path.join(__dirname,'dist'),{recursive:true});
fs.writeFileSync(path.join(__dirname,'dist/index.html'),html);
fs.writeFileSync('/tmp/tidecrawl-check.js','(function(){\n'+js+'\n})();');
console.log('built dist/index.html',html.length,'bytes from',files.length,'modules');
