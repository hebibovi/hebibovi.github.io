"""Xəritə çərçivələri: uzaq aeroportların öz lokal koordinat mərkəzi var (düz Yer proyeksiyası təhrif etməsin).
index.html-dəki REGIONS / AIRPORTS ilə eyni olmalıdır. AZ çərçivəsi: Azərbaycan + Tbilisi."""
import json, math, os
MZ = 110574
FRAMES = {'AZ': (40.6, 48.18), 'IST': (41.28, 28.73), 'TZX': (41.0, 39.79), 'SVO': (55.97, 37.41), 'TIV': (42.4, 18.72), 'PRG': (50.11, 14.25), 'FCO': (41.8, 12.25)}
SEA = {'AZ': -28}
# şəhər → (çərçivə, aeroport ICAO, mərkəz)
CITIES = {'IST': ('IST', 'LTFM', (41.030, 28.980)), 'TZX': ('TZX', 'LTCG', (41.000, 39.730)), 'TBS': ('AZ', 'UGTB', (41.710, 44.800)),
          'SVO': ('SVO', 'UUEE', (55.752, 37.617)), 'KHI': ('SVO', 'UUEE', (55.900, 37.430)), 'TIV': ('TIV', 'LYTV', (42.430, 18.700)),
          'PRG': ('PRG', 'LKPR', (50.080, 14.430)), 'FCO': ('FCO', 'LIRF', (41.897, 12.482)), 'FIU': ('FCO', 'LIRF', (41.770, 12.235))}
# Dəniz kənarındakı aeroportlar: düzləşdirmə zonası dar olur (AIRPORTS.flat ilə eyni): min yan, ehtiyat, uclar, keçid
FLAT = {'LTCG': (90, 40, 150, 260), 'LYTV': (90, 40, 120, 260), 'LIRF': (260, 150, 500, 900)}


class Airport:
    """oyundakı fixH-nin eynisi: aeroport ətrafında relyef zolaq səviyyəsinə düzəldilir"""
    def __init__(s, icao, ll2w):
        d = json.load(open(os.path.join(os.path.dirname(__file__), '..', 'assets', 'airports', icao + '.json')))
        (a, b) = [ll2w(e['lat'], e['lon']) for e in d['runways'][0]['ends'].values()]
        s.L = math.dist(a, b); s.c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); s.u = ((b[0] - a[0]) / s.L, (b[1] - a[1]) / s.L); s.elev = d['elevation_m']
        fmin, pad, fx, s.bl = FLAT.get(icao, (260, 150, 500, 900)); s.fx = fx
        P = [(p['position']['lat'], p['position']['lon']) for p in d['stands']] + [q for p in d['stands'] for r in p['taxi_out'].values() for q in r]
        P += [q for a in d['aprons'] for q in a] + [q for t in d['taxiways'] for q in t['pts']] + [q for b in d['buildings'] for q in b['poly']] + [(e['lat'], e['lon']) for r in d['extra_runways'] for e in r['ends'].values()]
        v = [s.uv(*ll2w(*q))[1] for q in P]
        if icao in FLAT: s.f = (min(3300, max(fmin, -min(v) + pad)), min(3300, max(fmin, max(v) + pad)))
        else: w = min(3300, max([fmin] + [abs(q) + pad for q in v])); s.f = (w, w)

    def uv(s, x, z):
        rx, rz = x - s.c[0], z - s.c[1]
        return rx * s.u[0] + rz * s.u[1], -rx * s.u[1] + rz * s.u[0]

    def fix(s, x, z, h):
        u, v = s.uv(x, z); d = math.hypot(max(0, abs(u) - (s.L / 2 + s.fx)), max(0, abs(v) - (s.f[1] if v > 0 else s.f[0])))
        if d >= s.bl: return h
        t = d / s.bl; return s.elev + (h - s.elev) * t * t * (3 - 2 * t)
