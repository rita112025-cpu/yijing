/* 農曆表逐日比對 ICU（Node 內建 Intl 的中國曆，獨立天文推算） */
const Z = require("../engine.js"), f = new Intl.DateTimeFormat("en-u-ca-chinese", { timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric" });
let n = 0; const bad = [];
for (let k = Z.dn(1901, 1, 1), e = Z.dn(2100, 12, 31); k <= e; k++) { const s = Z.dn2solar(k), p = Object.fromEntries(f.formatToParts(Date.UTC(s.y, s.m - 1, s.d)).map(x => [x.type, x.value])), l = Z.dn2lunar(k), a = `${l.y}-${l.m}${l.leap ? "bis" : ""}-${l.d}`, b = `${p.relatedYear}-${p.month}-${p.day}`; n++; if (a !== b) bad.push(`${s.y}-${s.m}-${s.d} 表=${a} ICU=${b}`); }
console.log(`逐日 ${n} 天，不一致 ${bad.length} 天`); console.log([...new Set(bad.map(x => x.slice(0, 7)))].join(" "), "\n", bad.slice(0, 5).join("\n "));
