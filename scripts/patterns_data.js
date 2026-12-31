// Prints the pattern gallery data as JSON, computed by the real designer engine. Used by scripts/build_patterns.py
const fs=require('fs'),path=require('path');
let s=fs.readFileSync(path.join(__dirname,'../board-designer/board-designer.js'),'utf8').replace('root.GKBoard = {','root.GKBoard = { PRESETS, frac, DEF, WN, WC,');
new Function('globalThis',s)(globalThis);const X=globalThis.GKBoard,M='maple',W='walnut',C='cherry';
const T=JSON.parse(fs.readFileSync(path.join(__dirname,'patterns.json'),'utf8'));
console.log(JSON.stringify(T.map(t=>{const end=t.mode==='end',R=end?t.rows:1,f=X.PRESETS[t.mode].find(p=>p[0]===t.preset)[2],n=t.pal.length;
 const g=Array.from({length:R},(_,r)=>Array.from({length:t.cols},(_,c)=>Math.min(n-1,f(c,r,t.cols,R,n))));
 const st={...X.DEF,mode:t.mode,cols:t.cols,rows:end?t.rows:10,w:end?1.5:0.75,pal:t.pal,preset:t.preset,grid:end?g:Array.from({length:10},()=>g[0])};
 const P=end?X.planEnd(st):X.planEdge(st);
 return {...t,grid:g,colors:t.pal.map(p=>X.WC[p]),woods:t.pal.map(p=>X.WN[p]),code:X.encode(st),size:[X.frac(P.fin.W),X.frac(P.fin.L),X.frac(P.fin.T)],glueups:P.glueups,
  panels:end?P.panels.map(p=>({id:p.id,slices:p.slices,len:X.frac(p.len),strips:p.strips.map(q=>[X.WN[q.sp],X.frac(q.w)])})):null,
  cut:P.cut.map(c=>[c.qty,X.WN[c.sp],X.frac(c.w),X.frac(c.t),X.frac(c.L)]),flips:end?P.order.filter(o=>o.flip).length:0,bf:Object.entries(P.lumber).map(([k,v])=>[X.WN[k],Math.ceil(v*10)/10])}})));
