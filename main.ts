// Tiny spreadsheet evaluator for make.fun's formula subset (kit SPEC.md).
import{mkdirSync as M,readdirSync as D,readFileSync as R,writeFileSync as W}from'node:fs';
import{join as J}from'node:path';
const I=process.env.MAKEFUN_INPUT_DIR??'/input',O=process.env.MAKEFUN_OUTPUT_DIR??'/output';
const MK=c=>({e:c}),V=MK('#VALUE!'),NA=MK('#N/A'),NU=MK('#NUM!'),RF=MK('#REF!'),DV=MK('#DIV/0!'),NM=MK('#NAME?'),CI=MK('#CIRC!');
const XE=v=>v!==null&&typeof(v)=='object'&&typeof(v.e)=='string',TN=v=>typeof(v)=='number',TS=v=>typeof(v)=='string',TB=v=>typeof(v)=='boolean';
const FIN=x=>isFinite(x)?x:NU,MF=Math.floor,MT=Math.trunc;
const TRE=/\s*(?:(\d+(?:\.\d+)?)|("(?:[^"]|"")*")|(\$?[A-Z]\$?[1-9]\d{0,2}(?::\$?[A-Z]\$?[1-9]\d{0,2})?)(?![A-Za-z0-9_.(])|([A-Za-z_][A-Za-z0-9_.]*)|(<>|<=|>=|[-+*/^&=<>%(),]))/y;
function P(src){
const ts=[];let m;TRE.lastIndex=0;
while(m=TRE.exec(src))ts.push(m);
let i=0;const isOp=v=>ts[i]?.[5]==v;
const prim=()=>{const t=ts[i++];
if(t[1])return['l',+t[1]];
if(t[2])return['l',t[2].slice(1,-1).replaceAll('""','"')];
if(t[3]){const[p,q=p]=t[3].replaceAll('$','').split(':').map(s=>[s.charCodeAt(0)-64,+s.slice(1)]);return['g',[Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.max(p[0],q[0]),Math.max(p[1],q[1])],p===q?1:0];}
if(t[4]){const w=t[4].toUpperCase();
if(isOp('(')){const a=[];for(i++;!isOp(')');isOp(',')&&i++)a.push(cmp());i++;return['f',w,a];}
return w=='TRUE'?['l',true]:w=='FALSE'?['l',false]:['?',w];}
const e=cmp();i++;return e;};
const un=()=>isOp('-')||isOp('+')?['u',ts[i++][5],un()]:prim();
const bin=(nx,ops)=>()=>{let a=nx();while(ts[i]&&ops.includes(ts[i][5])){const op=ts[i++][5];a=['b',op,a,nx()];}return a;};
const cmp=bin(bin(bin(bin(bin(()=>{let a=un();while(isOp('%')){i++;a=['%',a];}return a;},['^']),['*','/']),['+','-']),['&']),['=','<>','<','>','<=','>=']);
return cmp();
}
function DP(n,q=[]){const k=n[0];
if(k=='g')q.push(n[1]);else if(k=='b'){DP(n[2],q);DP(n[3],q);}else if(k=='u')DP(n[2],q);else if(k=='%')DP(n[1],q);else if(k=='f')for(const a of n[2])DP(a,q);
return q;}
const NRE=/^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*(%?)\s*$/;
const N=v=>{if(TN(v))return v;if(v===null)return 0;if(XE(v))throw v;if(TB(v))return v?1:0;const m=NRE.exec(v);if(m)return m[2]=='%'?+m[1]/100:+m[1];throw V;};
const T=v=>{if(TS(v))return v;if(v===null)return'';if(XE(v))throw v;if(TB(v))return v?'TRUE':'FALSE';return String(Number(v.toPrecision(15)));};
const B=v=>{if(TB(v))return v;if(XE(v))throw v;if(v===null)return false;if(TN(v))return v!==0;const u=v.toUpperCase();if(u=='TRUE')return true;if(u=='FALSE')return false;throw V;};
const RK=v=>TN(v)?0:TS(v)?1:2,BD=o=>TN(o)?0:TS(o)?'':false;
const OR=(a,b)=>{if(a===null||b===null){if(a==b)return 0;
if(a===null)a=BD(b);else b=BD(a);}
const ra=RK(a),rb=RK(b);
if(ra!=rb)return ra<rb?-1:1;
if(ra==1){a=a.toLowerCase();b=b.toLowerCase();}
return a<b?-1:a>b?1:0;};
const FM=v=>XE(v)?v.e:TB(v)?(v?'TRUE':'FALSE'):TS(v)?JSON.stringify(v):v===null?'0':String(v);
const DF=(y,m,d)=>{y-=m<=2?1:0;const e=MF(y/400),o=y-e*400;return e*146097+o*365+MF(o/4)-MF(o/100)+MF((153*(m+(m>2?-3:9))+2)/5)+d-719469;};
function EV(text){
const cs=[],F=[],mp=new Map();
for(const line of text.split('\n')){if(!line)continue;
const[ref,tx]=line.split('\t'),c=ref.charCodeAt(0)-64,r=+ref.slice(1),f=tx[0]=='=';
const cl=[ref,c,r,f,f?P(tx.slice(1)):null,f?undefined:tx[0]=="'"?tx.slice(1):tx=='TRUE'?true:tx=='FALSE'?false:/^-?\d+(\.\d+)?$/.test(tx)?+tx:tx];
cs.push(cl);mp.set(r*32+c,cl);if(f)F.push(cl);}
const reach=(f,t,seen)=>{for(const rc of DP(f[4]))for(const g of F)if(g[1]>=rc[0]&&g[1]<=rc[2]&&g[2]>=rc[1]&&g[2]<=rc[3]){if(g===t)return true;if(!seen.has(g)){seen.add(g);if(reach(g,t,seen))return true;}}return false;};
const cc=new Set();
for(const f of F)if(reach(f,f,new Set()))cc.add(f);
const cv=(c,r)=>{const x=mp.get(r*32+c);
if(!x)return null;if(!x[3])return x[5];if(cc.has(x))return CI;
if(x[5]===undefined){try{const v=ev(x[4]);x[5]=v===null?0:v;}catch(e){if(!XE(e))throw e;x[5]=e;}}
return x[5];};
const RO=n=>n[0]=='g'?n[1]:null;
const CO=q=>{const o=[];for(let r=q[1];r<=q[3];r++)for(let c=q[0];c<=q[2];c++)o.push(cv(c,r));return o;};
const NS=args=>{const o=[];
for(const a of args){const q=RO(a);
if(q){for(const v of CO(q)){if(XE(v))throw v;if(TN(v))o.push(v);}}
else o.push(N(ev(a)));}
return o;};
const AG=(a,f)=>f(NS(a));
const LK=(v,list,t)=>{let f=-1;
for(let k=0;k<list.length;k++){const x=list[k];if(x===null||XE(x)||RK(x)!=RK(v))continue;const o=OR(x,v);
if(t==0){if(o==0)return k;}else if(t==1?o<=0:o>=0)f=k;else break;}
return f;};
const CT=(a,l,h)=>a.length>=l&&a.length<=h;
const SD=(a,l)=>{if(!CT(a,1,2))return V;const t=T(ev(a[0]));
const n=a.length==2?MT(N(ev(a[1]))):1;if(n<0)return V;
return l?t.slice(0,n):n==0?'':t.slice(-n);};
const PT=(a,k)=>{if(!CT(a,1,1))return V;const n=MF(N(ev(a[0])));
if(n<61||n>2958465)return NU;const z=n-25569;
let y=MF(z/365.2425)+1970;
while(DF(y+1,1,1)<=z)y++;while(DF(y,1,1)>z)y--;
let m=1;while(m<12&&DF(y,m+1,1)<=z)m++;
return[y,m,z-DF(y,m,1)+1][k];};
const FN={
SUM:a=>AG(a,xs=>FIN(xs.reduce((s,x)=>s+x,0))),
AVERAGE:a=>AG(a,xs=>xs.length?FIN(xs.reduce((s,x)=>s+x,0)/xs.length):DV),
MIN:a=>AG(a,xs=>xs.length?Math.min(...xs):0),
MAX:a=>AG(a,xs=>xs.length?Math.max(...xs):0),
COUNT:a=>{let n=0;for(const x of a){const q=RO(x);
if(q){for(const v of CO(q))if(TN(v))n++;}
else{const v=ev(x);if(TN(v)||TB(v))n++;else if(TS(v)){try{N(v);n++;}catch{}}}}
return n;},
IF:a=>{if(!CT(a,2,3))return V;return B(ev(a[0]))?ev(a[1]):a.length==3?ev(a[2]):false;},
VLOOKUP:(a,v=a[0]?ev(a[0]):null,q=a[1]?RO(a[1]):null,col=a[2]?MT(N(ev(a[2]))):0,ap=a.length==4?B(ev(a[3])):true,k=0)=>(!CT(a,3,4)?V:XE(v)?v:v===null?NA:!q?V:col<1?V:col>q[2]-q[0]+1?RF:(k=LK(v,CO([q[0],q[1],q[0],q[3]]),ap?1:0))<0?NA:cv(q[0]+col-1,q[1]+k)),
INDEX:(a,q=a[0]?RO(a[0]):null,r0=a[1]?MT(N(ev(a[1]))):0,c0=a[2]?MT(N(ev(a[2]))):1,one=q&&a.length==2&&q[1]==q[3]&&q[2]>q[0],row=one?1:r0,col=one?r0:c0)=>(!CT(a,2,3)?V:!q?V:row<1||col<1?V:row>q[3]-q[1]+1||col>q[2]-q[0]+1?RF:cv(q[0]+col-1,q[1]+row-1)),
MATCH:(a,v=a[0]?ev(a[0]):null,q=a[1]?RO(a[1]):null,t=a[2]?MT(N(ev(a[2]))):1)=>(!CT(a,2,3)?V:XE(v)?v:v===null?NA:!q?V:q[1]!=q[3]&&q[0]!=q[2]?NA:(t=LK(v,CO(q),Math.sign(t)))<0?NA:t+1),
CONCAT:a=>{let s='';for(const x of a){const q=RO(x);for(const v of q?CO(q):[ev(x)])s+=T(v);}return s;},
LEFT:a=>SD(a,true),RIGHT:a=>SD(a,false),
LEN:a=>CT(a,1,1)?T(ev(a[0])).length:V,
DATE:a=>{if(!CT(a,3,3))return V;const p=a.map(x=>MT(N(ev(x))));
if(p[0]<1900||p[0]>9999)return NU;const ms=p[0]*12+p[1]-1,yy=MF(ms/12),m=ms-yy*12+1;
const s=DF(yy,m,p[2])+25569;return s<61||s>2958465?NU:s;},
YEAR:a=>PT(a,0),MONTH:a=>PT(a,1),DAY:a=>PT(a,2)};
function ev(n){const k=n[0];
if(k=='l')return n[1];
if(k=='g')return n[2]?cv(n[1][0],n[1][1]):V;
if(k=='?')return NM;
if(k=='u'){const v=ev(n[2]);if(n[1]=='+')return v;const x=N(v);return x===0?0:-x;}
if(k=='%')return N(ev(n[1]))/100;
if(k=='f'){const f=FN[n[1]];return f?f(n[2]):NM;}
const op=n[1],a=ev(n[2]),b=ev(n[3]);
if(op=='&')return T(a)+T(b);
if('=<>'.includes(op[0])){
if(XE(a))return a;if(XE(b))return b;const o=OR(a,b);
return op=='='?o==0:op=='<>'?o!=0:op=='<'?o<0:op=='>'?o>0:op=='<='?o<=0:o>=0;}
const x=N(a),y=N(b);
if(op!='/'&&op!='^')return FIN(op=='+'?x+y:op=='-'?x-y:x*y);
if(op=='/')return y===0?DV:FIN(x/y);
const pw=Math.pow(x,y);return x===0&&y===0?NU:x===0&&y<0?DV:isNaN(pw)?NU:FIN(pw);}
let out='';for(const x of cs)if(x[3])out+=x[0]+'\t'+FM(cv(x[1],x[2]))+'\n';
return out;
}
for(const id of D(I)){M(J(O,id),{recursive:true});W(J(O,id,'values.txt'),EV(R(J(I,id,'workbook.txt'),'utf8')));}
