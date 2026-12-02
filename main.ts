// Tiny spreadsheet evaluator for make.fun's formula subset (kit SPEC.md): refs, ranges, arithmetic, %, comparisons, IF, SUM/AVERAGE/MIN/MAX/COUNT, VLOOKUP, INDEX, MATCH, CONCAT, LEFT/RIGHT/LEN, DATE/YEAR/MONTH/DAY, coercions, errors, #CIRC!.
import { mkdirSync as M, readdirSync as D, readFileSync as R, writeFileSync as W } from 'node:fs';
import { join as J } from 'node:path';
const I = process.env.MAKEFUN_INPUT_DIR ?? '/input', O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output', E = {};
for (const c of '#DIV/0! #VALUE! #REF! #NAME? #N/A #NUM! #CIRC!'.split(' ')) E[c] = { e: c };
const [V, NA, NU, RF, DV, NM, CI] = ['#VALUE!', '#N/A', '#NUM!', '#REF!', '#DIV/0!', '#NAME?', '#CIRC!'].map((c) => E[c]);
const XE = (v) => v !== null && typeof (v) == 'object' && typeof (v.e) == 'string', FIN = (x) => (Number.isFinite(x) ? x : NU), MF = Math.floor;
const TRE = /\s*(?:(\d+(?:\.\d+)?)|("(?:[^"]|"")*")|(\$?[A-Z]\$?[1-9]\d{0,2}(?::\$?[A-Z]\$?[1-9]\d{0,2})?)(?![A-Za-z0-9_.(])|([A-Za-z_][A-Za-z0-9_.]*)|(<>|<=|>=|[-+*/^&=<>%(),]))/y;
const CEL = (s) => [s.charCodeAt(0) - 64, +s.slice(1)], LEV = { '=': 1, '<>': 1, '<': 1, '>': 1, '<=': 1, '>=': 1, '&': 2, '+': 3, '-': 3, '*': 4, '/': 4, '^': 5 };
function P(src) {
const ts = []; let m; TRE.lastIndex = 0;
while (TRE.lastIndex < src.length && (m = TRE.exec(src))) ts.push(m);
let i = 0; const isOp = (v) => ts[i]?.[5] == v;
const prim = () => { const t = ts[i++];
if (t[1]) return ['l', +t[1]];
if (t[2]) return ['l', t[2].slice(1, -1).replaceAll('""', '"')];
if (t[3]) { const [p, q = p] = t[3].replaceAll('$', '').split(':').map(CEL); return ['g', [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])], p === q ? 1 : 0]; }
if (t[4]) { const w = t[4].toUpperCase();
if (isOp('(')) { i++; const a = []; if (!isOp(')')) { a.push(expr(1)); while (isOp(',')) { i++; a.push(expr(1)); } } i++; return ['f', w, a]; }
return w == 'TRUE' ? ['l', true] : w == 'FALSE' ? ['l', false] : ['?', w]; }
const e = expr(1); i++; return e; };
const un = () => (isOp('-') || isOp('+') ? ['u', ts[i++][5], un()] : prim());
const atom = () => { let a = un(); while (isOp('%')) { i++; a = ['%', a]; } return a; };
const expr = (min) => { let a = atom(); while (ts[i] && LEV[ts[i][5]] >= min) { const op = ts[i++][5]; a = ['b', op, a, expr(LEV[op] + 1)]; } return a; };
return expr(1);
}
function DP(n, q) { const k = n[0];
if (k == 'g') q.push(n[1]); else if (k == 'b') { DP(n[2], q); DP(n[3], q); } else if (k == 'u') DP(n[2], q); else if (k == '%') DP(n[1], q); else if (k == 'f') for (const a of n[2]) DP(a, q); }
const NRE = /^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*(%?)\s*$/;
const N = (v) => { if (typeof (v) == 'number') return v; if (v === null) return 0; if (XE(v)) return v; if (typeof (v) == 'boolean') return v ? 1 : 0; const m = NRE.exec(v); return m ? (m[2] == '%' ? +m[1] / 100 : +m[1]) : V; };
const T = (v) => { if (typeof (v) == 'string') return v; if (v === null) return ''; if (XE(v)) return v; if (typeof (v) == 'boolean') return v ? 'TRUE' : 'FALSE'; return v === 0 ? '0' : String(Number(v.toPrecision(15))); };
const B = (v) => { if (typeof (v) == 'boolean') return v; if (XE(v)) return v; if (v === null) return false; if (typeof (v) == 'number') return v !== 0; const u = v.toUpperCase(); return u == 'TRUE' ? true : u == 'FALSE' ? false : V; };
const RK = (v) => (typeof (v) == 'number' ? 0 : typeof (v) == 'string' ? 1 : 2);
const BD = (v, o) => (v === null ? (typeof (o) == 'number' ? 0 : typeof (o) == 'string' ? '' : false) : v);
const OR = (a, b) => { if (a === null || b === null) { if (a == b) return 0; a = BD(a, b); b = BD(b, a); }
const ra = RK(a), rb = RK(b); if (ra != rb) return ra < rb ? -1 : 1;
if (ra == 1) { const x = a.toLowerCase(), y = b.toLowerCase(); return x < y ? -1 : x > y ? 1 : 0; }
return a < b ? -1 : a > b ? 1 : 0; };
const ST = (a, b) => a !== null && b !== null && !XE(a) && !XE(b) && RK(a) == RK(b);
const DF = (y, m, d) => { y -= m <= 2 ? 1 : 0; const e = MF(y / 400), o = y - e * 400; return e * 146097 + o * 365 + MF(o / 4) - MF(o / 100) + MF((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 719469; };
const CF = (z) => { z += 719468; const e = MF(z / 146097), o = z - e * 146097, y = MF((o - MF(o / 1460) + MF(o / 36524) - MF(o / 146096)) / 365), d = o - (365 * y + MF(y / 4) - MF(y / 100)), p = MF((5 * d + 2) / 153), m = p + (p < 10 ? 3 : -9); return [y + e * 400 + (m <= 2 ? 1 : 0), m, d - MF((153 * p + 2) / 5) + 1]; };
const FM = (v) => (XE(v) ? v.e : typeof (v) == 'boolean' ? (v ? 'TRUE' : 'FALSE') : typeof (v) == 'string' ? JSON.stringify(v) : v === null ? '0' : String(v === 0 ? 0 : v));
function EV(text) {
const cs = [], mp = new Map();
for (const line of text.split('\n')) { if (!line) continue;
const [ref, tx] = line.split('\t'), c = ref.charCodeAt(0) - 64, r = +ref.slice(1), f = tx.startsWith('=');
const cl = [ref, c, r, f, f ? P(tx.slice(1)) : null, f ? undefined : tx.startsWith("'") ? tx.slice(1) : tx == 'TRUE' ? true : tx == 'FALSE' ? false : /^-?\d+(\.\d+)?$/.test(tx) ? +tx : tx];
cs.push(cl); mp.set(r * 32 + c, cl); }
const F = cs.filter((x) => x[3]), ds = new Map();
for (const f of F) { const q = []; DP(f[4], q); const out = new Set();
for (const rc of q) for (const g of F) if (g[1] >= rc[0] && g[1] <= rc[2] && g[2] >= rc[1] && g[2] <= rc[3]) out.add(g);
ds.set(f, out); }
const cc = new Set();
for (const f of F) { const seen = new Set(), stk = [...ds.get(f)];
while (stk.length) { const w = stk.pop(); if (w === f) { cc.add(f); break; } if (!seen.has(w)) { seen.add(w); for (const x of ds.get(w)) stk.push(x); } } }
const cv = (c, r) => { const x = mp.get(r * 32 + c);
if (!x) return null; if (!x[3]) return x[5]; if (cc.has(x)) return CI;
if (x[5] === undefined) { const v = ev(x[4]); x[5] = v === null ? 0 : v; } return x[5]; };
const RO = (n) => (n[0] == 'g' ? n[1] : null);
const CO = (q) => { const o = []; for (let r = q[1]; r <= q[3]; r++) for (let c = q[0]; c <= q[2]; c++) o.push(cv(c, r)); return o; };
const NS = (args) => { const o = [];
for (const a of args) { const q = RO(a);
if (q) { for (const v of CO(q)) { if (XE(v)) return v; if (typeof (v) == 'number') o.push(v); } }
else { const v = N(ev(a)); if (XE(v)) return v; o.push(v); } }
return o; };
const AG = (a, f) => { const xs = NS(a); return XE(xs) ? xs : f(xs); };
const LK = (v, list, t) => { let f = -1;
for (let k = 0; k < list.length; k++) { const x = list[k]; if (!ST(x, v)) continue; const o = OR(x, v);
if (t == 0) { if (o == 0) return k; } else if (t == 1 ? o <= 0 : o >= 0) f = k; else break; }
return f; };
const WH = (v) => (XE(v) ? v : Math.trunc(v)), CT = (a, l, h) => a.length >= l && a.length <= h;
const SD = (a, l) => { if (!CT(a, 1, 2)) return V; const t = T(ev(a[0])); if (XE(t)) return t;
const n = a.length == 2 ? WH(N(ev(a[1]))) : 1; if (XE(n)) return n; if (n < 0) return V;
return l ? t.slice(0, n) : n == 0 ? '' : t.slice(-n); };
const PT = (a, k) => { if (!CT(a, 1, 1)) return V; let n = N(ev(a[0])); if (XE(n)) return n; n = MF(n); return n < 61 || n > 2958465 ? NU : CF(n - 25569)[k]; };
const FN = {
SUM: (a) => AG(a, (xs) => FIN(xs.reduce((s, x) => s + x, 0))),
AVERAGE: (a) => AG(a, (xs) => (xs.length ? FIN(xs.reduce((s, x) => s + x, 0) / xs.length) : DV)),
MIN: (a) => AG(a, (xs) => (xs.length ? Math.min(...xs) : 0)),
MAX: (a) => AG(a, (xs) => (xs.length ? Math.max(...xs) : 0)),
COUNT: (a) => { let n = 0; for (const x of a) { const q = RO(x);
if (q) { for (const v of CO(q)) if (typeof (v) == 'number') n++; }
else { const v = ev(x); if (typeof (v) == 'number') n++; else if (typeof (v) == 'boolean' || (typeof (v) == 'string' && !XE(N(v)))) n++; } }
return n; },
IF: (a) => { if (!CT(a, 2, 3)) return V; const c = B(ev(a[0])); return XE(c) ? c : c ? ev(a[1]) : a.length == 3 ? ev(a[2]) : false; },
VLOOKUP: (a, v = a[0] ? ev(a[0]) : null, q = a[1] ? RO(a[1]) : null, col = a[2] ? WH(N(ev(a[2]))) : 0, ap = a.length == 4 ? B(ev(a[3])) : true, k = 0) => (!CT(a, 3, 4) ? V : XE(v) ? v : v === null ? NA : !q ? V : XE(col) ? col : XE(ap) ? ap : col < 1 ? V : col > q[2] - q[0] + 1 ? RF : (k = LK(v, CO([q[0], q[1], q[0], q[3]]), ap ? 1 : 0)) < 0 ? NA : cv(q[0] + col - 1, q[1] + k)),
INDEX: (a, q = a[0] ? RO(a[0]) : null, r0 = a[1] ? WH(N(ev(a[1]))) : 0, c0 = a[2] ? WH(N(ev(a[2]))) : 1, row = q && a.length == 2 && q[1] == q[3] && q[2] > q[0] ? 1 : r0, col = q && a.length == 2 && q[1] == q[3] && q[2] > q[0] ? r0 : c0) => (!CT(a, 2, 3) ? V : !q ? V : XE(r0) ? r0 : XE(c0) ? c0 : row < 1 || col < 1 ? V : row > q[3] - q[1] + 1 || col > q[2] - q[0] + 1 ? RF : cv(q[0] + col - 1, q[1] + row - 1)),
MATCH: (a, v = a[0] ? ev(a[0]) : null, q = a[1] ? RO(a[1]) : null, t = a[2] ? WH(N(ev(a[2]))) : 1) => (!CT(a, 2, 3) ? V : XE(v) ? v : v === null ? NA : !q ? V : XE(t) ? t : q[1] != q[3] && q[0] != q[2] ? NA : (t = LK(v, CO(q), Math.sign(t))) < 0 ? NA : t + 1),
CONCAT: (a) => { let s = ''; for (const x of a) { const q = RO(x); for (const v of q ? CO(q) : [ev(x)]) { const t = T(v); if (XE(t)) return t; s += t; } } return s; },
LEFT: (a) => SD(a, true), RIGHT: (a) => SD(a, false),
LEN: (a) => { if (!CT(a, 1, 1)) return V; const t = T(ev(a[0])); return XE(t) ? t : t.length; },
DATE: (a) => { if (!CT(a, 3, 3)) return V; const p = a.map((x) => WH(N(ev(x)))); for (const v of p) if (XE(v)) return v;
if (p[0] < 1900 || p[0] > 9999) return NU; const ms = p[0] * 12 + p[1] - 1, yy = MF(ms / 12), s = DF(yy, ms - yy * 12 + 1, 1) + p[2] - 1 + 25569;
return s < 61 || s > 2958465 ? NU : s; },
YEAR: (a) => PT(a, 0), MONTH: (a) => PT(a, 1), DAY: (a) => PT(a, 2) };
function ev(n) { const k = n[0];
if (k == 'l') return n[1];
if (k == 'g') return n[2] ? cv(n[1][0], n[1][1]) : V;
if (k == '?') return NM;
if (k == 'u') { const v = ev(n[2]); if (n[1] == '+') return v; const x = N(v); return XE(x) ? x : x === 0 ? 0 : -x; }
if (k == '%') { const x = N(ev(n[1])); return XE(x) ? x : x / 100; }
if (k == 'f') { const f = FN[n[1]]; return typeof (f) == 'function' ? f(n[2]) : NM; }
return BN(n[1], ev(n[2]), ev(n[3])); }
const CP = { '=': (o) => o == 0, '<>': (o) => o != 0, '<': (o) => o < 0, '>': (o) => o > 0, '<=': (o) => o <= 0, '>=': (o) => o >= 0 };
function BN(op, a, b) {
if (op == '&') { const s = T(a); if (XE(s)) return s; const t = T(b); return XE(t) ? t : s + t; }
if (CP[op]) { if (XE(a)) return a; if (XE(b)) return b; return CP[op](OR(a, b)); }
const x = N(a); if (XE(x)) return x; const y = N(b); if (XE(y)) return y;
if (op == '+') return FIN(x + y); if (op == '-') return FIN(x - y); if (op == '*') return FIN(x * y);
if (op == '/') return y === 0 ? DV : FIN(x / y);
if (x === 0 && y === 0) return NU; if (x === 0 && y < 0) return DV;
const p = Math.pow(x, y); return Number.isNaN(p) ? NU : FIN(p); }
let out = ''; for (const x of cs) if (x[3]) out += x[0] + '\t' + FM(cv(x[1], x[2])) + '\n';
return out;
}
for (const id of D(I).sort()) { M(J(O, id), { recursive: true }); W(J(O, id, 'values.txt'), EV(R(J(I, id, 'workbook.txt'), 'utf8'))); }
