// Collect every spoken line from ninja-journey/eps/*.js -> lines.json [[who,text,dur],...]
import fs from 'fs';import vm from 'vm';import path from 'path';
const dir=path.resolve(path.dirname(new URL(import.meta.url).pathname),'../../ninja-journey/eps');const ctx={LONG:{}};
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.js')).sort())vm.runInNewContext(fs.readFileSync(path.join(dir,f),'utf8'),ctx);
const du=x=>Math.max(2.2,1.1+x.length*.062),out=[];
for(const S in ctx.LONG)for(const ep of ctx.LONG[S])if(ep)for(const b of ep.beats)for(const L of b.filter(x=>Array.isArray(x)&&x.every(y=>typeof y=='string'&&y.includes(':'))))for(const x of L){const k=x.indexOf(':'),t=x.slice(k+1);out.push([x.slice(0,k),t,du(t)])}
fs.writeFileSync(process.argv[2]||'lines.json',JSON.stringify(out));console.log(out.length,'lines');
