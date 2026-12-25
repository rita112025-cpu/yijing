"""產生 reference.json：以 Swiss Ephemeris（Moshier 模式）與 astronomy-engine 作為公開星曆對照。
需要：pip install pyswisseph astronomy-engine。執行：python make-reference.py > reference.json"""
import json, random, swisseph as s, astronomy as a
s.set_sid_mode(s.SIDM_LAHIRI)
F = s.FLG_MOSEPH; SPAN = 360 / 27; J0 = 2440587.5
sid = lambda jd: s.calc_ut(jd, s.MOON, F | s.FLG_SIDEREAL)[0][0]
ms = lambda jd: round((jd - J0) * 86400000)
def bisect(f, lo, hi):
    for _ in range(50):
        mid = (lo + hi) / 2
        if f(mid): hi = mid
        else: lo = mid
    return hi
random.seed(27)
day = s.julday(2026, 12, 25, 4)  # 台灣時間 2026-12-25 12:00
pts = [day + h / 24 for h in (-4, 0, 8, 19.98)] + [s.julday(random.randint(1900, 2100), random.randint(1, 12), random.randint(1, 28), random.random() * 24) for _ in range(500)]
def row(jd):
    y, m, d, h = s.revjul(jd); t = a.Time.Make(y, m, d, 0, 0, 0).AddDays(h / 24)
    return dict(ms=ms(jd), lon=round(sid(jd), 6), aeTropical=round(a.EclipticGeoMoon(t).lon, 6), ayan=round(s.get_ayanamsa_ut(jd), 6), lit=round(s.pheno_ut(jd, s.MOON, F)[1], 6))
# 自 2026-12-01 起連續 30 次換宿時刻（涵蓋全部 27 條邊界）
cross = []; jd = s.julday(2026, 12, 1, 0); k = int(sid(jd) / SPAN)
while len(cross) < 30:
    n = jd + .1
    if int(sid(n) / SPAN) != k:
        t = bisect(lambda x: int(sid(x) / SPAN) != k, jd, n); k = int(sid(t) / SPAN); cross.append(dict(ms=ms(t), to=k))
    jd = n
ph = []; q = a.SearchMoonQuarter(a.Time.Make(2026, 12, 1, 0, 0, 0))
for _ in range(12):
    ph.append(dict(ms=ms(q.time.ut + 2451545.0), target=q.quarter * 90)); q = a.NextMoonQuarter(q)
print(json.dumps(dict(source='Swiss Ephemeris ' + s.version + ' (Moshier, SIDM_LAHIRI) / astronomy-engine', points=[row(p) for p in pts], crossings=cross, quarters=ph), separators=(',', ':')))
