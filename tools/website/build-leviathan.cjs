// Builds website/hero/leviathan.bin from website/riven-mark.svg: node tools/website/build-leviathan.cjs
// Layout: uint32 points, uint32 triangles, int16 x,y,z per point (1/600 unit), uint16 indices. Front half only.
const fs=require('fs'),path=require('path');const site=path.join(__dirname,'..','..','website');
const svg=fs.readFileSync(path.join(site,'riven-mark.svg'),'utf8');
const d=svg.match(/ d="([^"]+)"/)[1];
// parse M L C Z
const tok=d.match(/[MLCZ]|-?\d*\.?\d+/g);let i=0,cur,cmd;const loops=[];let loop;
const STEP=0.55;
function line(a,b){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/STEP));for(let k=1;k<=n;k++)loop.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}
const num=()=>+tok[i++];
while(i<tok.length){if(/[A-Z]/.test(tok[i]))cmd=tok[i++];
 if(cmd==='M'){cur=[num(),num()];loop=[cur];loops.push(loop);cmd='L'}
 else if(cmd==='L'){const p=[num(),num()];line(cur,p);cur=p}
 else if(cmd==='C'){const a=[num(),num()],b=[num(),num()],p=[num(),num()];const L=Math.hypot(p[0]-cur[0],p[1]-cur[1]),n=Math.max(1,Math.round(L/STEP));for(let k=1;k<=n;k++){const t=k/n,u=1-t;loop.push([0,1].map(j=>u*u*u*cur[j]+3*u*u*t*a[j]+3*u*t*t*b[j]+t*t*t*p[j]))}cur=p}
 else if(cmd==='Z'){line(loop[loop.length-1],loop[0]);loop.pop()}}
console.log(loops.map(l=>l.length));
const segs=[];for(const l of loops)for(let k=0;k<l.length;k++)segs.push([l[k],l[(k+1)%l.length]]);
const dist=(x,y)=>{let m=1e9;for(const[a,b]of segs){const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));const q=(a[0]+dx*t-x)**2+(a[1]+dy*t-y)**2;if(q<m)m=q}return Math.sqrt(m)};
const inside=(x,y)=>{let c=false;for(const[a,b]of segs)if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c;return c};
const pts=[],z=[];const seen=new Set();for(const l of loops)for(const p of l){const k=p.map(v=>v.toFixed(3)).join();if(seen.has(k))continue;seen.add(k);pts.push(p);z.push(0)}
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const nb=pts.length;const G=0.72;let row=0;
for(let y=4;y<92;y+=G*.866,row++)for(let x=10+(row%2)*G/2;x<86;x+=G)if(inside(x,y)){const q=dist(x,y);if(q>.3){pts.push([x,y]);z.push(q)}}
console.log('pts',nb,pts.length);
// Bowyer-Watson w/ jitter, good enough for ~6k
const P=pts.map(p=>[p[0]+(rnd()-.5)*1e-4,p[1]+(rnd()-.5)*1e-4]);const n=P.length;P.push([-1000,-1000],[1100,-1000],[50,2000]);
const cc=(a,b,c)=>{const[A,B,C]=[P[a],P[b],P[c]];const D=2*(A[0]*(B[1]-C[1])+B[0]*(C[1]-A[1])+C[0]*(A[1]-B[1]));const s=p=>p[0]*p[0]+p[1]*p[1];const x=(s(A)*(B[1]-C[1])+s(B)*(C[1]-A[1])+s(C)*(A[1]-B[1]))/D,y=(s(A)*(C[0]-B[0])+s(B)*(A[0]-C[0])+s(C)*(B[0]-A[0]))/D;return{a,b,c,x,y,r:(A[0]-x)**2+(A[1]-y)**2}};
let T=[cc(n,n+1,n+2)],done=[];const order=[...Array(n).keys()].sort((a,b)=>P[a][0]-P[b][0]);
for(const k of order){const[x,y]=P[k];const E=new Map();const keep=[];for(const t of T){const dx=x-t.x;if(dx>0&&dx*dx>t.r){done.push(t);continue}if(dx*dx+(y-t.y)**2<t.r){for(const[u,v]of[[t.a,t.b],[t.b,t.c],[t.c,t.a]]){const key=u<v?u+'_'+v:v+'_'+u;E.has(key)?E.set(key,null):E.set(key,[u,v])}}else keep.push(t)}T=keep;for(const e of E.values())if(e)T.push(cc(e[0],e[1],k))}
done.push(...T);
const tris=[];for(const t of done){if(t.a>=n||t.b>=n||t.c>=n)continue;const A=pts[t.a],B=pts[t.b],C=pts[t.c];const gx=(A[0]+B[0]+C[0])/3,gy=(A[1]+B[1]+C[1])/3;if(!inside(gx,gy))continue;const ar=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);if(Math.abs(ar)<1e-5)continue;tris.push(ar<0?[t.a,t.b,t.c]:[t.a,t.c,t.b])}// y flip => CCW
console.log('tris',tris.length);
// smooth distance (Laplacian) keeps ridge soft
const adj=pts.map(()=>new Set());for(const[a,b,c]of tris){adj[a].add(b).add(c);adj[b].add(a).add(c);adj[c].add(a).add(b)}
let h=z.slice();for(let it=0;it<3;it++)h=h.map((v,k)=>k<nb?0:.5*v+.5*[...adj[k]].reduce((s,j)=>s+h[j],0)/adj[k].size);
const H=h.map(v=>{const t=Math.min(1,v/6.2);return 4.6*Math.pow(t,.72)});
console.log('max h',Math.max(...h));
const head=new Uint32Array([n,tris.length]);const pos=new Int16Array(n*3);pts.forEach((p,k)=>{pos[k*3]=Math.round((p[0]-48)*600);pos[k*3+1]=Math.round((48-p[1])*600);pos[k*3+2]=Math.round(H[k]*600)});
const idx=new Uint16Array(tris.flat());
fs.writeFileSync(path.join(site,'hero','leviathan.bin'),Buffer.concat([Buffer.from(head.buffer),Buffer.from(pos.buffer),Buffer.from(idx.buffer)]));
console.log(fs.statSync(path.join(site,'hero','leviathan.bin')).size,require('zlib').gzipSync(fs.readFileSync(path.join(site,'hero','leviathan.bin'))).length,'boundary',nb);
