// Pixel font: 5x7 column bitmaps (bit 0 = top row), proportional spacing, tinted atlases.
const FONT_HEX=('0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649552250 0005030000'+
' 001C224100 0041221C00 14083E0814 08083E0808 0050300000 0808080808 0060600000 2010080402'+
' 3E5149453E 00427F4000 4261514946 2141454B31 1814127F10 2745454539 3C4A494930 0171090503'+
' 3649494936 064949291E 0036360000 0056360000 0814224100 1414141414 0041221408 0201510906'+
' 324979413E 7E1111117E 7F49494936 3E41414122 7F4141221C 7F49494941 7F09090901 3E4149497A'+
' 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F020C027F 7F0408107F 3E4141413E'+
' 7F09090906 3E4151215E 7F09192946 4649494931 01017F0101 3F4040403F 1F2040201F 3F4038403F'+
' 6314081463 0708700807 6151494543 007F414100 0204081020 0041417F00 0402010204 4040404040'+
' 0001020400 2054545478 7F48444438 3844444420 384444487F 3854545418 087E090102 0C5252523E'+
' 7F08040478 00447D4000 2040443D00 7F10284400 00417F4000 7C04180478 7C08040478 3844444438'+
' 7C14141408 081414187C 7C08040408 4854545420 043F444020 3C4040207C 1C2040201C 3C4030403C'+
' 4428102844 0C5050503C 4464544C44 0008364100 00007F0000 0041360800 0804081008'+
// extras from 0x7f: ep diamond, lock, check, left, right, up, down, heart, pip, empty pip
' 081C3E1C08 787E797E78 1830180C06 081C2A0808 08082A1C08 04027F0204 10207F2010 0E1F3E1F0E 1C3E3E3E1C 1C2222221C').split(' ');
const IC={ep:'\x7f',lock:'\x80',ok:'\x81',l:'\x82',r:'\x83',u:'\x84',d:'\x85',heart:'\x86',pip:'\x87',pip0:'\x88'};
const GLY=[];
(function(){for(let i=0;i<FONT_HEX.length;i++){const cols=[];for(let c=0;c<5;c++)cols.push(parseInt(FONT_HEX[i].substr(c*2,2),16));
  let a=0,b=4;while(a<5&&!cols[a])a++;while(b>=0&&!cols[b])b--;
  if(i===0){GLY.push({o:0,w:2,cols});continue;}
  GLY.push({o:a,w:b-a+1,cols});}})();
const fontAtlas={};
function atlasFor(col){let a=fontAtlas[col];if(a)return a;a=mkCanvas(GLY.length*6,7);const g=a.getContext('2d');g.fillStyle=col;
  for(let i=0;i<GLY.length;i++){const c=GLY[i].cols;for(let x=0;x<5;x++)for(let y=0;y<7;y++)if(c[x]>>y&1)g.fillRect(i*6+x,y,1,1);}
  return fontAtlas[col]=a;}
function txtW(s,sc){let w=0;for(let i=0;i<s.length;i++){const g=GLY[s.charCodeAt(i)-32];w+=(g?g.w:3)+1;}return(w-1)*(sc||1);}
// al: 0 left, 1 centre, 2 right. sh: shadow colour. sc: integer scale.
function txt(s,x,y,col,al,sh,sc){s=String(s);sc=sc||1;x=round(x);y=round(y);
  if(al)x-=al===1?round(txtW(s,sc)/2):txtW(s,sc);
  if(sh)txt(s,x+sc,y+sc,sh,0,null,sc);
  const a=atlasFor(col||'#fff');
  for(let i=0;i<s.length;i++){const gi=s.charCodeAt(i)-32,g=GLY[gi];if(!g){x+=4*sc;continue;}
    if(gi>0)ctx.drawImage(a,gi*6+g.o,0,g.w,7,x,y,g.w*sc,7*sc);x+=(g.w+1)*sc;}
  return x;}
function wrapTxt(s,w){const out=[];for(const para of String(s).split('\n')){let line='';
  for(const word of para.split(' ')){const t=line?line+' '+word:word;if(txtW(t)>w&&line){out.push(line);line=word;}else line=t;}
  out.push(line);}return out;}
function txtBlock(s,x,y,w,col,lh){const L=wrapTxt(s,w);for(let i=0;i<L.length;i++)txt(L[i],x,y+i*(lh||9),col);return L.length*(lh||9);}
