/* מנוע משותף לסדרת "ביטי בונה אתר": HTML ו־CSS */
const P=window.PART,$=s=>document.querySelector(s);
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const IMG=new URL('../web/img/',location.href).href;
const SERIES=[['code','🤖','ביטי והאי של הקוד','codeDone'],['space','🚀','ביטי בחלל','spaceDone'],['deep','🌊','ביטי במעמקים','deepDone'],
 ['html1','🏗️','HTML 1','html1Done'],['html2','🔗','HTML 2','html2Done'],['html3','🧱','HTML 3','html3Done'],
 ['css1','🎨','CSS 1','css1Done'],['css2','📦','CSS 2','css2Done'],['css3','🧩','CSS 3','css3Done']];
const SI=SERIES.findIndex(s=>s[0]==P.id),PREV=SERIES[SI-1],NEXT=SERIES[SI+1];
const flag=k=>{try{return localStorage.getItem(k)=='1'}catch(e){return false}},setFlag=k=>{try{localStorage.setItem(k,'1')}catch(e){}};
let SV={},DR={},SEEN={};try{SV=JSON.parse(localStorage.getItem(P.id+'Stars'))||{};DR=JSON.parse(localStorage.getItem(P.id+'Code'))||{};SEEN=JSON.parse(localStorage.getItem(P.id+'Seen'))||{}}catch(e){}
const store=(k,v)=>{try{localStorage.setItem(P.id+k,JSON.stringify(v))}catch(e){}};
const L=P.levels,CSSM=P.mode=='css';
if(SV[L.length-1]>0&&!flag(P.flag))setFlag(P.flag);

/* ---------- עזרים לבדיקות ---------- */
const q=(d,s)=>d.querySelector(s),qa=(d,s)=>[...d.querySelectorAll(s)];
const tx=e=>e?e.textContent.replace(/\s+/g,' ').trim():'';
const px=v=>parseFloat(v)||0;
const filled=c=>!!c&&c!='rgba(0, 0, 0, 0)'&&c!='transparent';
const notBlack=c=>filled(c)&&c!='rgb(0, 0, 0)';
const notWhite=c=>filled(c)&&c!='rgb(255, 255, 255)';
const loaded=i=>!!i&&i.complete&&i.naturalWidth>0;
const after=(a,b)=>!!a&&!!b&&!!(a.compareDocumentPosition(b)&4);
const urules=d=>{const st=d.getElementById('__u');try{return st&&st.sheet?[...st.sheet.cssRules]:[]}catch(e){return[]}};
const rulesFor=(d,re)=>urules(d).filter(r=>r.selectorText&&re.test(r.selectorText));
const comments=d=>{const w=d.createTreeWalker(d,128);const a=[];while(w.nextNode())a.push(w.currentNode);return a};
const hasTxt=(e,t)=>tx(e).includes(t);

/* ---------- מבנה הדף ---------- */
document.body.innerHTML=`<main>
<div class="top"><a class="chip" href="../">🏠 דף הבית</a><h1>${P.emoji} ${P.title}</h1><span class="chip" id="tot">⭐ 0</span></div>
<div id="menu"></div>
<div id="game">
 <div class="top"><button class="alt" id="toMenu">→ לכל השלבים</button><h2 id="lvT"></h2><button class="alt" id="lesBtn">📖 הסבר</button></div>
 <div class="wrap">
  <div class="pane">
   <div id="intro"></div>
   <b>🎯 מה צריך שיהיה:</b><ul id="chk"></ul>
   <div class="frames${CSSM?' col':''}"><figure><figcaption>🎯 המטרה (דוגמה)</figcaption><iframe id="goal" sandbox="allow-same-origin" title="המטרה"></iframe></figure>
   <figure><figcaption>👀 הדף שלכם</figcaption><iframe id="view" sandbox="allow-same-origin" title="הדף שלכם"></iframe></figure></div>
  </div>
  <div class="pane">
   <div class="top"><b>🧩 בלוקים (לחצו כדי להוסיף)</b></div>
   <div class="pal" id="pal"></div>
   ${CSSM?'<details class="html" id="htmlBox"><summary>📄 ה־HTML של הדף (לקריאה בלבד)</summary><pre id="htmlPre"></pre></details>':''}
   <div class="top"><b>⌨️ ${CSSM?'קוד ה־CSS שלכם':'קוד ה־HTML שלכם'}</b><button class="alt" id="rst">↺ להתחלה</button></div>
   <div class="ed"><div id="gut">1</div><div class="area"><div id="hl"></div><pre id="hi" aria-hidden="true"></pre><textarea id="ta" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off"></textarea></div></div>
   <div id="lint"></div>
   <div class="bar"><button id="check">✔ בדיקה</button><button class="alt" id="hint">💡 רמז</button><button class="alt" id="solB" style="display:none">👀 הצג פתרון</button></div>
   <div id="msg"></div>
   <div class="tips">${CSSM?'💡 כל כלל: בורר { תכונה: ערך; } · Tab מוסיף רווחים · Ctrl+Enter בודק':'💡 כשכותבים תגית פותחת, הסוגרת נוספת לבד · Tab מוסיף רווחים · Ctrl+Enter בודק'}</div>
  </div>
 </div>
</div>
</main>
<div class="modal" id="win"><div class="box" id="winB"></div></div>`;
$('#ta').placeholder=CSSM?'/* כתבו כאן CSS במקלדת, או לחצו על בלוק */':'כתבו כאן HTML במקלדת, או לחצו על בלוק';
const ta=$('#ta'),hi=$('#hi'),gut=$('#gut'),hl=$('#hl'),view=$('#view'),goal=$('#goal');
const tot=()=>$('#tot').textContent='⭐ '+Object.values(SV).reduce((a,b)=>a+b,0);tot();
const stars=n=>'⭐'.repeat(n)+'☆'.repeat(3-n);

/* ---------- צביעת קוד ---------- */
function colTag(t){const m=t.match(/^(<\/?!?)([\w-]*)([\s\S]*?)(\/?>)?$/);if(!m)return '<span class="t-p">'+esc(t)+'</span>';
 const at=m[3].replace(/([^\s="'<>]+)(\s*=\s*)?("[^"]*"?|'[^']*'?|[^\s"'=<>]+)?|([^\s])/g,(a,n,eq,v,o)=>o?'<span class="t-p">'+esc(o)+'</span>':'<span class="t-a">'+esc(n)+'</span>'+(eq?'<span class="t-p">'+esc(eq)+'</span>':'')+(v?'<span class="t-v">'+esc(v)+'</span>':''));
 return '<span class="t-p">'+esc(m[1])+'</span><span class="t-g">'+esc(m[2])+'</span>'+at+(m[4]?'<span class="t-p">'+esc(m[4])+'</span>':'')}
function colCSS(s){let d=0,o='';s.replace(/(\/\*[\s\S]*?(?:\*\/|$))|([{}])|([^{}\/]+|\/)/g,(a,cm,br,t)=>{
 if(cm)o+='<span class="t-cm">'+esc(cm)+'</span>';else if(br){if(br=='{')d++;else d=Math.max(0,d-1);o+='<span class="t-p">'+br+'</span>'}
 else if(d==0)o+='<span class="t-sel">'+esc(t)+'</span>';
 else o+=t.replace(/([\w-]+)(\s*:)([^;]*)(;?)|([^\s])/g,(a,p,c,v,sc,x)=>x?esc(x):'<span class="t-pr">'+esc(p)+'</span><span class="t-p">'+c+'</span><span class="t-v">'+esc(v)+'</span><span class="t-p">'+sc+'</span>')});return o}
function colHTML(s){let o='';s.replace(/(<!--[\s\S]*?(?:-->|$))|(<style\b[^>]*>)([\s\S]*?)(<\/style>|$)|(<\/?[a-zA-Z!][^<>]*>?)|([^<]+)|(<)/gi,(a,cm,so,css,sc,tag,text,lt)=>{
 if(cm)o+='<span class="t-cm">'+esc(cm)+'</span>';else if(so)o+=colTag(so)+colCSS(css)+(sc?colTag(sc):'');else if(tag)o+=colTag(tag);else if(text)o+='<span class="t-txt">'+esc(text)+'</span>';else o+='<span class="t-p">&lt;</span>'});return o}
const color=s=>CSSM?colCSS(s):colHTML(s);

/* ---------- בודק שגיאות ---------- */
const VOID=['br','hr','img','input','meta','link','base','col','area','source','wbr'];
const TAGS=['html','head','body','title','meta','link','style','base','script','h1','h2','h3','h4','h5','h6','p','b','strong','i','em','u','s','mark','small','sub','sup','br','hr','span','div','a','img','ul','ol','li','table','tr','td','th','thead','tbody','tfoot','caption','form','input','button','label','select','option','textarea','header','nav','main','section','article','aside','footer','figure','figcaption','blockquote','q','code','pre','abbr','time','video','audio','source','iframe','details','summary','dl','dt','dd','del','ins','kbd','fieldset','legend','center','big','font','col','colgroup','address','cite','wbr','canvas','svg','picture','template'];
const PROPS=['color','background-color','background','font-size','font-family','font-weight','font-style','text-align','text-decoration','line-height','letter-spacing','margin','margin-top','margin-bottom','margin-left','margin-right','padding','padding-top','padding-bottom','padding-left','padding-right','border','border-radius','border-color','border-width','border-style','width','height','max-width','min-height','display','flex-direction','flex-wrap','justify-content','align-items','gap','box-shadow','transform','transition','cursor','opacity','list-style','text-shadow','vertical-align','overflow','position','top','left'];
function lev(a,b){const d=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let pr=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,pr+(a[i-1]==b[j-1]?0:1));pr=t}}return d[b.length]}
function sugg(n,list,f=x=>x){let best=null,bd=Math.min(3,Math.ceil(n.length/2));list.forEach(x=>{const d=lev(n,x);if(d<bd){bd=d;best=x}});return best?' אולי התכוונתם ל־'+f(best)+'?':''}
const lineAt=(s,i)=>s.slice(0,i).split('\n').length;
function lintHTML(s){const st=[];let i=0;const E=(i,m)=>({ln:lineAt(s,i),m});
 while(i<s.length){const k=s.indexOf('<',i);if(k<0)break;i=k;
  if(s.startsWith('<!--',i)){const e=s.indexOf('-->',i+4);if(e<0)return E(i,'הערה שנפתחה עם <!-- צריכה להיסגר עם -->');i=e+3;continue}
  if(/^<!doctype/i.test(s.slice(i,i+9))){const e=s.indexOf('>',i);if(e<0)return E(i,'חסר > בסוף <!DOCTYPE html>');i=e+1;continue}
  const m=s.slice(i).match(/^<(\/?)\s*([^\s>\/<]*)/),close=m[1]=='/',raw=m[2];
  if(!raw){if(close)return E(i,'אחרי </ צריך לבוא שם של תגית, למשל </p>');i++;continue}
  if(/[֐-׿]/.test(raw))return E(i,'שמות של תגיות כותבים באנגלית: <p>, <h1>... עברית כותבים רק בין התגיות.');
  if(!/^[a-zA-Z][\w-]*$/.test(raw)){i++;continue}
  const name=raw.toLowerCase(),e=s.indexOf('>',i),n2=s.indexOf('<',i+1);
  if(e<0||(n2>=0&&n2<e))return E(i,'חסר > שסוגר את התגית <'+(close?'/':'')+name+'>');
  const inner=s.slice(i+m[0].length,e);
  if(raw!=name)return E(i,'שמות של תגיות כותבים באותיות קטנות: <'+(close?'/':'')+name+'>');
  if(!TAGS.includes(name))return E(i,'אין תגית בשם <'+name+'>.'+sugg(name,TAGS,x=>'<'+x+'>'));
  if((inner.match(/"/g)||[]).length%2)return E(i,'במאפיין של <'+name+'> חסרות מירכאות. כל ערך נכתב בין שתי מירכאות: name="ערך"');
  if(/[֐-׿]/.test(inner.replace(/"[^"]*"|'[^']*'/g,'')))return E(i,'בתוך התגית <'+name+'> יש עברית מחוץ למירכאות. עברית כותבים בין התגיות, או בתוך "מירכאות" של מאפיין.');
  if(/=\s*(\/?\s*$|\s[\w-]+\s*=)/.test(inner))return E(i,'אחרי = צריך לכתוב ערך בתוך מירכאות, למשל href="ערך"');
  if(!/^(\s+[^\s="'\/]+(\s*=\s*("[^"]*"|'[^']*'|[^\s"'=]+))?)*\s*\/?$/.test(inner))return E(i,'המאפיינים בתגית <'+name+'> לא כתובים נכון. כל מאפיין: שם="ערך", ורווח בין מאפיין למאפיין.');
  if(close){if(VOID.includes(name))return E(i,'<'+name+'> היא תגית בודדת: אין לה תגית סוגרת </'+name+'>.');
   if(inner.trim())return E(i,'בתגית סוגרת לא כותבים מאפיינים. רק </'+name+'>');
   const top=st[st.length-1];if(!top)return E(i,'יש כאן </'+name+'> מיותרת: אין <'+name+'> פתוחה.');
   if(top.n!=name){if(st.some(x=>x.n==name))return{ln:lineAt(s,top.i),m:'התגית <'+top.n+'> (שורה '+lineAt(s,top.i)+') לא נסגרה לפני </'+name+'>. סוגרים קודם את מה שנפתח אחרון.'};return E(i,'התגית <'+top.n+'> (שורה '+lineAt(s,top.i)+') נסגרת עם </'+top.n+'>, ולא עם </'+name+'>.')}
   st.pop();i=e+1;continue}
  if(name=='style'||name=='script'){const c=s.toLowerCase().indexOf('</'+name,e);if(c<0)return E(i,'התגית <'+name+'> לא נסגרה. צריך </'+name+'>');
   if(name=='style'){const r=lintCSS(s.slice(e+1,c));if(r)return{ln:r.ln+lineAt(s,e)-1,m:r.m}}i=s.indexOf('>',c)+1||s.length;continue}
  if(!VOID.includes(name)&&!/\/\s*$/.test(inner))st.push({n:name,i});i=e+1}
 if(st.length){const t=st[st.length-1];return{ln:lineAt(s,t.i),m:'התגית <'+t.n+'> שנפתחה בשורה '+lineAt(s,t.i)+' לא נסגרה. צריך לכתוב </'+t.n+'>'}}
 return null}
function lintCSS(s0){const cm=s0.indexOf('/*'),s=s0.replace(/\/\*[\s\S]*?\*\//g,a=>a.replace(/[^\n]/g,' '));
 if(s.includes('/*'))return{ln:lineAt(s0,s.indexOf('/*')),m:'הערה שנפתחה עם /* צריכה להיסגר עם */'};
 const E=(i,m)=>({ln:lineAt(s,i),m});let i=0;const known=CSSM?knownNames():null;
 while(i<s.length){while(i<s.length&&/\s/.test(s[i]))i++;if(i>=s.length)break;
  const j=s.indexOf('{',i),cb=s.indexOf('}',i);
  if(cb>=0&&(j<0||cb<j)){const pre=s.slice(i,cb);if(/[\w-]+\s*:/.test(pre)){const w=pre.trim().split(/\s+/)[0];return E(i,'חסר { אחרי הבורר. כותבים כך: '+w+' { תכונה: ערך; }')}return E(cb,'יש כאן } מיותר, שלא סוגר שום כלל.')}
  if(j<0){const rest=s.slice(i);if(/[\w-]+\s*:/.test(rest))return E(i,'התכונות צריכות להיות בתוך בורר וסוגריים מסולסלים, למשל: h1 { color: red; }');return E(i,'חסר { אחרי הבורר «'+rest.trim().slice(0,30)+'»')}
  const sel=s.slice(i,j).trim(),si=i;
  if(!sel)return E(j,'לפני { צריך לכתוב בורר: על מה הכלל חל? למשל h1 או .card');
  if(/[;{]/.test(sel)||/^[\w-]+\s*:\s*[^:]+$/.test(sel)&&!/:(hover|focus|active|first-child|last-child|nth-child)/.test(sel))return E(si,'התכונות צריכות להיות בתוך { }. קודם בורר, אחר כך { תכונה: ערך; }');
  if(/[֐-׿]/.test(sel))return E(si,'בורר כותבים באנגלית: שם של תגית (h1), class עם נקודה (.card) או id עם # (#fish).');
  try{document.createDocumentFragment().querySelector(sel)}catch(e){return E(si,'הבורר «'+sel+'» לא תקין.')}
  for(const part of sel.split(',')){const tags=part.replace(/::?[\w-]+(\([^)]*\))?/g,'').replace(/\[[^\]]*\]/g,'').match(/(^|[\s>+~])([a-zA-Z][\w-]*)/g)||[];
   for(const t0 of tags){const t=t0.replace(/^[\s>+~]/,'').toLowerCase();if(TAGS.includes(t)||t=='html'||t=='body')continue;
    if(known&&known.cls.includes(t))return E(si,'«'+t+'» הוא שם של class. כדי לבחור class כותבים נקודה לפני השם: .'+t);
    if(known&&known.ids.includes(t))return E(si,'«'+t+'» הוא id. כדי לבחור id כותבים # לפני השם: #'+t);
    return E(si,'אין תגית בשם '+t+'.'+sugg(t,TAGS))}}
  let k=s.indexOf('}',j+1);const nb=s.indexOf('{',j+1);
  if(k<0||(nb>=0&&nb<k))return E(j,'חסר } שסוגר את הכלל של «'+sel+'» (שורה '+lineAt(s,j)+').');
  let p=j+1;for(const dcl of s.slice(j+1,k).split(';')){const di=p+dcl.search(/\S|$/);p+=dcl.length+1;if(!dcl.trim())continue;
   const c=dcl.indexOf(':');if(c<0)return E(di,'חסר : בין שם התכונה לערך, למשל color: red;');
   const prop=dcl.slice(0,c).trim().toLowerCase(),val=dcl.slice(c+1).trim();
   if(/\n\s*[\w-]+\s*:/.test(dcl.slice(c+1)))return E(di,'חסר ; בסוף השורה. כל תכונה נגמרת בנקודה־פסיק.');
   if(!/^[a-z-]+$/.test(prop)||!CSS.supports(prop,'inherit'))return E(di,'אין תכונה בשם «'+prop+'».'+sugg(prop,PROPS));
   if(!val)return E(di,'חסר ערך אחרי '+prop+':');
   if(!CSS.supports(prop,val)){let h='';if(/^\d+(\.\d+)?$/.test(val)&&val!='0'&&!/weight|opacity|line-height|z-index|flex/.test(prop))h=' למספרים צריך יחידה, למשל '+val+'px';
    else if(/[֐-׿]/.test(val))h=' ערכים כותבים באנגלית, למשל red או center.';
    return E(di,'הערך «'+val+'» לא מתאים לתכונה '+prop+'.'+h)}}
  i=k+1}
 return null}
function knownNames(){const h=lvHTML(),cls=[],ids=[];h.replace(/class="([^"]*)"/g,(a,c)=>{c.split(/\s+/).forEach(x=>x&&cls.push(x))});h.replace(/id="([^"]*)"/g,(a,x)=>{ids.push(x)});return{cls,ids}}
const lint=s=>CSSM?lintCSS(s):lintHTML(s);

/* ---------- תצוגה ---------- */
const lvHTML=()=>lv.html||P.html||'';
function doc(code){const h=CSSM?lvHTML()+'\n<style id="__u">\n'+code+'\n</style>':code;
 const head='<meta charset="utf-8" data-e><base href="'+IMG+'"><style>:where(html){direction:rtl;font-family:Arial,sans-serif}:where(img){max-width:100%}:where(table[border]){border-collapse:collapse}:where(td,th){padding:4px 8px}</style>';
 const m=h.match(/^\s*<!doctype[^>]*>/i);return m?m[0]+head+h.slice(m[0].length):head+h}
function frameHooks(f){const d=f.contentDocument;if(!d)return;d.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a');if(!a)return;e.preventDefault();const h=a.getAttribute('href')||'';
 if(h.startsWith('#')){const t=d.getElementById(h.slice(1));if(t)t.scrollIntoView({behavior:'smooth'});return}note('🔗 בדף אמיתי, הקישור היה פותח את: '+(h||'(אין href)'),'#1971c2')});
 d.addEventListener('submit',e=>e.preventDefault())}
let rendering=null;
function render(code){return new Promise(r=>{view.onload=()=>{frameHooks(view);r()};view.srcdoc=doc(code)})}
async function evaluate(){const code=ta.value;await render(code);const d=view.contentDocument,S=e=>view.contentWindow.getComputedStyle(e);
 const res=lv.chk.map(([,f])=>{try{return !!f(d,S,code)}catch(e){return false}});
 [...$('#chk').children].forEach((li,i)=>li.classList.toggle('ok',res[i]));
 const e=lint(code);if(e){$('#lint').className='bad';$('#lint').textContent='🐞 שורה '+e.ln+': '+e.m;mark(e.ln)}else{$('#lint').className='ok';$('#lint').textContent=code.trim()?'✔ אין שגיאות כתיב בקוד':'';mark(0)}
 return{res,e}}
let tm=0;function schedule(){clearTimeout(tm);tm=setTimeout(evaluate,350)}

/* ---------- תפריט ושיעורים ---------- */
function seriesBar(){return '<div class="series">'+SERIES.map((s,i)=>{const op=i==0||flag(SERIES[i-1][3])||flag(s[3]),cur=i==SI;
 return op&&!cur?'<a href="../'+s[0]+'/">'+s[1]+' '+s[2]+(flag(s[3])?' ✔':'')+'</a>':'<span class="'+(cur?'cur':'lk')+'">'+(op?s[1]:'🔒')+' '+s[2]+(flag(s[3])?' ✔':'')+'</span>'}).join('')+'</div>'}
function menu(){$('#game').style.display='none';$('#menu').style.display='block';
 $('#menu').innerHTML=seriesBar()+'<p class="story">'+P.story+'</p>'+P.worlds.map((w,wi)=>'<div class="world"><div class="top"><h3>'+w.t+' <small>· '+w.s+'</small></h3><button class="alt" data-les="'+wi+'">📖 הסבר</button></div><div class="lvls">'+L.map((l,i)=>{if(l.w!=wi)return '';const op=i==0||SV[i-1]>0;
  return '<button class="lv'+(op?'':' lk')+'" data-i="'+i+'"'+(op?'':' disabled')+'><b>'+(op?l.e:'🔒')+'</b>'+(i+1)+'. '+l.n+'<span>'+(SV[i]?stars(SV[i]):'')+'</span></button>'}).join('')+'</div></div>').join('')+
  (NEXT?(flag(P.flag)?'<div class="world center"><h3>'+NEXT[1]+' החלק הבא פתוח!</h3><a href="../'+NEXT[0]+'/"><button>'+NEXT[1]+' לחלק הבא: '+NEXT[2]+'</button></a></div>':'<div class="world center" style="opacity:.75"><h3>🔒 החלק הבא: '+NEXT[2]+'</h3><p>נפתח אחרי שמסיימים את כל '+L.length+' השלבים כאן.</p></div>'):'')}
$('#menu').onclick=e=>{const b=e.target.closest('.lv');if(b&&!b.disabled)return open(+b.dataset.i);const ls=e.target.closest('[data-les]');if(ls)lesson(+ls.dataset.les)};
$('#toMenu').onclick=menu;
const fixImg=h=>h.replace(/src="(?!https?:|\/|data:)/g,'src="'+IMG);
function lesson(wi,then){const w=P.worlds[wi];SEEN[wi]=1;store('Seen',SEEN);
 $('#winB').innerHTML='<h2>📖 '+w.t+'</h2><p>'+w.intro+'</p><div class="les">'+w.items.map(([c,d,demo],k)=>'<div class="li"><pre>'+(w.css||CSSM&&!/^\s*</.test(c)?colCSS(c):colHTML(c))+'</pre><p>'+d+'</p>'+(demo?'<div class="demo" data-d="'+k+'"></div>':'')+'</div>').join('')+'</div>'+(w.tips?'<p>💡 '+w.tips+'</p>':'')+
  '<p>⌨️ אפשר ללחוץ על בלוק כדי להוסיף אותו לקוד, או להקליד במקלדת.</p><div class="center"><button id="lesOk">הבנתי, בונים! 🏗️</button></div>';
 w.items.forEach(([c,d,demo],k)=>{if(!demo)return;const el=$('#winB').querySelector('[data-d="'+k+'"]'),sh=el.attachShadow({mode:'open'});
  sh.innerHTML='<style>:host{display:block}.pg{direction:rtl;font-family:Arial,sans-serif;background:#fff;color:#000;padding:8px 10px;border-radius:8px;border:1px solid #ccc;overflow:auto}.pg img{max-width:100%}table[border]{border-collapse:collapse}td,th{padding:4px 8px}</style><div class="pg">'+fixImg(demo===1?c:demo)+'</div>'});
 $('#win').classList.add('on');$('#lesOk').onclick=()=>{$('#win').classList.remove('on');if(then)then()}}
$('#lesBtn').onclick=()=>lesson(lv.w);

/* ---------- עורך ---------- */
function refresh(){const v=ta.value;hi.innerHTML=color(v)+'\n';gut.textContent=Array.from({length:v.split('\n').length},(_,i)=>i+1).join('\n');sync();if(lv){DR[LI]=v;store('Code',DR)}schedule()}
function sync(){hi.scrollTop=ta.scrollTop;hi.scrollLeft=ta.scrollLeft;gut.scrollTop=ta.scrollTop;if(hl.dataset.ln)hl.style.top=(8+(hl.dataset.ln-1)*22-ta.scrollTop)+'px'}
function mark(ln){if(!ln){hl.className='';delete hl.dataset.ln;return}hl.dataset.ln=ln;hl.className='bad';sync()}
function ins(t){ta.focus();if(!document.execCommand('insertText',false,t))ta.setRangeText(t,ta.selectionStart,ta.selectionEnd,'end');refresh()}
ta.addEventListener('scroll',sync);
ta.addEventListener('input',e=>{const v=ta.value,s=ta.selectionStart;
 if(e.inputType=='insertText'&&e.data&&e.data.includes('>')&&!CSSM&&!e.data.slice(e.data.lastIndexOf('>')).includes('<')){const gp=s-(e.data.length-e.data.lastIndexOf('>')-1),m=v.slice(0,gp).match(/<([a-zA-Z][\w-]*)(\s[^<>]*)?>$/);
  if(m&&!VOID.includes(m[1].toLowerCase())&&!/\/>$/.test(m[0])&&!v.slice(s).startsWith('</'+m[1])){ta.setRangeText('</'+m[1]+'>',s,s,'start')}}
 if(e.inputType=='insertText'&&e.data=='{'&&CSSM&&!/^\s*\}/.test(v.slice(s,s+3))){ta.setRangeText('}',s,s,'start')}
 if(e.inputType=='insertText'&&e.data&&(e.data[0]=='}'||e.data=='/')){const ls=v.lastIndexOf('\n',s-1)+1,line=v.slice(ls,s),tok=e.data[0]=='}'?'}':'</';
  if(line.endsWith(tok)&&/^ {2,}$/.test(line.slice(0,line.length-tok.length))){ta.setRangeText('',ls,ls+2,'preserve');ta.setSelectionRange(s-2,s-2)}}
 refresh()});
ta.addEventListener('keydown',e=>{const v=ta.value,s=ta.selectionStart,ls=v.lastIndexOf('\n',s-1)+1,line=v.slice(ls,s),ind=line.match(/^ */)[0],after=v.slice(s,v.indexOf('\n',s)<0?v.length:v.indexOf('\n',s));
 if(e.key=='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();check();return}
 if(e.key=='Tab'){e.preventDefault();ins('  ');return}
 if(e.key=='}'&&CSSM&&v[s]=='}'&&ta.selectionEnd==s){e.preventDefault();ta.setSelectionRange(s+1,s+1);return}
 if(e.key=='Enter'){e.preventDefault();const open=CSSM?/\{\s*$/.test(line):(/<([a-zA-Z][\w-]*)(\s[^<>]*)?>\s*$/.test(line)&&!VOID.includes((line.match(/<([a-zA-Z][\w-]*)(\s[^<>]*)?>\s*$/)||[])[1])&&!/<\/[\w-]+>\s*$/.test(line)),
  closeNext=CSSM?/^\s*\}/.test(after):/^\s*<\//.test(after);
  if(open&&closeNext){ins('\n'+ind+'  \n'+ind);const c=ta.selectionStart-ind.length-1;ta.setSelectionRange(c,c)}else ins('\n'+ind+(open?'  ':''))}});
$('#pal').onclick=e=>{const b=e.target.closest('.pb');if(!b)return;const[code,,,inline]=P.pal[b.dataset.k];mark(0);if(inline){ins(code);return}
 const v=ta.value;let s=ta.selectionStart;if(document.activeElement!==ta&&!ta.dataset.touched)s=v.length;
 const ls=v.lastIndexOf('\n',s-1)+1,le=v.indexOf('\n',s)<0?v.length:v.indexOf('\n',s),line=v.slice(ls,le);let ind=line.match(/^ */)[0],pre='';
 if(line.trim()===''){ta.setSelectionRange(ls,le)}else{ta.setSelectionRange(le,le);pre='\n';if(CSSM?/\{\s*$/.test(line):/<([a-zA-Z][\w-]*)(\s[^<>]*)?>\s*$/.test(line)&&!/<\/[\w-]+>\s*$/.test(line))ind+='  '}
 const txt=pre+code.split('\n').map(l=>ind+l.replace(/\t/g,'  ')).join('\n'),c=txt.indexOf('|');ins(txt.replace('|',''));
 if(c>=0){const pos=ta.selectionStart-(txt.length-1-c);ta.setSelectionRange(pos,pos)}ta.dataset.touched=1;refresh()};
ta.addEventListener('focus',()=>ta.dataset.touched=1);
function palette(){$('#pal').innerHTML=(lv.pal||[]).map(k=>{const[c,d,ty]=P.pal[k];return '<button class="pb k-'+ty+'" data-k="'+k+'"><code>'+esc(c.replace(/\|/g,'').replace(/\n\t*\n?/g,' … ').replace(/ … $/,''))+'</code><small>'+d+'</small></button>'}).join('')}

/* ---------- שלבים ---------- */
let LI=0,lv,fails=0,usedSol=false;
function note(t,c){$('#msg').textContent=t;$('#msg').style.color=c||''}
async function check(){const{res,e}=await evaluate();
 if(e){note('🐞 יש שגיאה בשורה '+e.ln+'. תקנו אותה ונסו שוב.','#e8590c');const top=8+(e.ln-1)*22;if(top<ta.scrollTop||top>ta.scrollTop+ta.clientHeight-30){ta.scrollTop=top-60;sync()}$('.ed').classList.remove('shake');void $('.ed').offsetWidth;$('.ed').classList.add('shake');fails++;solBtn();return}
 const bad=res.findIndex(x=>!x);if(bad<0)return win();
 fails++;solBtn();note('🤔 כמעט! עוד חסר: '+lv.chk[bad][0],'#e8590c')}
function solBtn(){$('#solB').style.display=fails>=3?'':'none'}
$('#check').onclick=check;
$('#hint').onclick=()=>note('💡 '+lv.hint,'#1971c2');
$('#solB').onclick=()=>{$('#winB').innerHTML='<h2>👀 הפתרון</h2><p>זה פתרון אחד אפשרי. נסו להבין כל שורה! אם תשתמשו בו, תקבלו בשלב הזה כוכב אחד.</p><pre>'+color(lv.sol)+'</pre><div class="center"><button id="useS">השתמשו בפתרון</button><button class="alt" id="noS">אנסה לבד</button></div>';
 $('#win').classList.add('on');$('#useS').onclick=()=>{usedSol=true;ta.value=lv.sol;refresh();$('#win').classList.remove('on')};$('#noS').onclick=()=>$('#win').classList.remove('on')};
$('#rst').onclick=()=>{ta.value=lv.start||'';mark(0);refresh();note('')};
function win(){const s=usedSol?1:fails==0?3:fails<=2?2:1;if(s>(SV[LI]||0)){SV[LI]=s;store('Stars',SV);tot()}note('🏆 מעולה! הדף נראה בדיוק כמו שצריך.','#2b9a66');
 const last=LI==L.length-1,first=last&&!flag(P.flag);if(last)setFlag(P.flag);const nw=!last&&L[LI+1].w!=lv.w;
 $('#winB').innerHTML='<div class="center"><div style="font-size:50px">🏆</div><h2>כל הכבוד!</h2><div style="font-size:30px">'+stars(s)+'</div><p>'+(s==3?'הצלחתם בניסיון הראשון!':usedSol?'השתמשתם בפתרון. נסו שוב לבד כדי לקבל עוד כוכבים.':'הצלחתם! בפעם הבאה נסו להצליח בפחות ניסיונות.')+'</p></div>'+
  (last?'<p>🎓 '+P.done+'</p>'+(NEXT?(first?'<p>🔓 <b>נפתח החלק הבא: '+NEXT[2]+'!</b></p>':'')+'<div class="center"><a href="../'+NEXT[0]+'/"><button>'+NEXT[1]+' לחלק הבא</button></a></div>':''):'')+(nw?'<p>🌟 סיימתם את העולם! בעולם הבא תלמדו תגיות ותכונות חדשות.</p>':'')+
  '<div class="center">'+(last?'':'<button id="wN">השלב הבא ←</button>')+'<button class="alt" id="wM">לכל השלבים</button></div>';
 setTimeout(()=>$('#win').classList.add('on'),400);
 const c=()=>$('#win').classList.remove('on');if(!last)$('#wN').onclick=()=>{c();open(LI+1)};$('#wM').onclick=()=>{c();menu()}}
function open(i){LI=i;lv=L[i];fails=0;usedSol=false;solBtn();$('#menu').style.display='none';$('#game').style.display='block';
 $('#lvT').textContent=lv.e+' שלב '+(i+1)+': '+lv.n;$('#intro').innerHTML=lv.t;note('');
 $('#chk').innerHTML=lv.chk.map(([l])=>'<li>'+l+'</li>').join('');palette();
 if(CSSM)$('#htmlPre').innerHTML=colHTML(lvHTML());
 goal.onload=()=>frameHooks(goal);goal.srcdoc=doc(lv.sol);
 ta.value=DR[i]!=null?DR[i]:(lv.start||'');delete ta.dataset.touched;mark(0);refresh();scrollTo(0,0);
 if(!SEEN[lv.w])lesson(lv.w)}
/* נעילה */
if(!PREV||flag(PREV[3]))menu();else{$('#menu').innerHTML='';$('#winB').innerHTML='<div class="center"><div style="font-size:60px">🔒</div><h2>החלק הזה עוד נעול</h2><p>'+P.title+' נפתח אחרי שמסיימים את <b>'+PREV[2]+'</b>. כל חלק בסדרה ממשיך את הקודם.</p><a href="../'+PREV[0]+'/"><button>'+PREV[1]+' חזרה ל־'+PREV[2]+'</button></a><a href="../"><button class="alt">🏠 דף הבית</button></a></div>';$('#win').classList.add('on')}
addEventListener('pageshow',()=>{if((!PREV||flag(PREV[3]))&&!$('#menu').innerHTML){$('#win').classList.remove('on');menu()}});
