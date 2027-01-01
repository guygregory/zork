"""Offline character sculpts. Distances are metres. +Y up, +Z faces the player.

Build with Python 3.12, numpy, scipy, scikit-image and fast-simplification.
The running game only downloads compressed, static GLBs. Pivots, eyes,
clothing, animation and accessories are separate parts in src/actors.ts.
"""
import gzip
import json
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import fast_simplification
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from skimage.measure import marching_cubes


class Form:
    def __init__(self, corner, end, pitch):
        self.start = np.array(corner, np.float32)
        self.pitch = pitch
        self.field = np.full(np.ceil((end - self.start) / pitch).astype(int) + 1, 1., np.float32)
        self.axis = [x + np.arange(n, dtype=np.float32) * pitch for x, n in zip(self.start, self.field.shape)]

    def patch(self, low, high):
        lo = np.maximum(0, np.floor((low - self.start) / self.pitch)).astype(int)
        hi = np.maximum(0, np.ceil((high - self.start) / self.pitch)).astype(int)
        region = tuple(slice(a, b + 1) for a, b in zip(lo, hi))
        return self.field[region], np.ix_(*(a[sl] for a, sl in zip(self.axis, region)))

    @staticmethod
    def blend(a, b, k, cut):
        if cut:
            a *= -1
        amount = np.maximum(k - np.abs(a - b), 0)
        np.minimum(a, b, out=a)
        a -= amount * amount * (.25 / k)
        if cut:
            a *= -1

    def mass(self, x, y, z, w, h, d, k=.006, angle=0., cut=False, pitch=0.):
        center = np.array([x, y, z])
        radii = np.array([w, h, d])
        c, s = np.cos(angle), np.sin(angle)
        a, b = np.cos(pitch), np.sin(pitch)
        matrix = np.array([[c, s, 0], [-a*s, a*c, b], [s*b, -b*c, a]], np.float32)
        extent = np.abs(matrix.T) @ radii * (1 + k / min(radii)) + .002
        old, (X, Y, Z) = self.patch(center - extent, center + extent)
        q = 0.
        for axis, size in zip(matrix, radii):
            dist = (X - x)*axis[0] + (Y - y)*axis[1] + (Z - z)*axis[2]
            q += np.square(dist / np.float32(size))
        self.blend(old, (np.sqrt(q) - 1)*min(radii), k, cut)

    def line(self, points, k=.004, cut=False):
        for a, b in zip(points, points[1:]):
            va, vb = np.array(a[:3]), np.array(b[:3])
            v = vb - va
            r, dr = a[3], b[3] - a[3]
            pad = max(a[3], b[3]) + k + .004
            old, axes = self.patch(np.minimum(va, vb)-pad, np.maximum(va, vb)+pad)
            rel = [p - np.float32(center) for p, center in zip(axes, va)]
            t = np.clip(sum(p*np.float32(delta) for p, delta in zip(rel, v))/(v@v), 0, 1).astype(np.float32)
            d = np.sqrt(sum(np.square(p - t*np.float32(delta)) for p, delta in zip(rel, v))) - (r + dr*t)
            self.blend(old, d, k, cut)

    def crease(self, points, width, depth):
        """Press a tapered line into the visible skin. Shifting the current
        surface avoids leaving isolated pits or cutting behind a fold."""
        path = np.array(points)
        pad = 3 * width
        field, (x, y, z) = self.patch(
            np.r_[path.min(axis=0) - pad, .04],
            np.r_[path.max(axis=0) + pad, self.axis[2][-1]])
        ridge = np.zeros(field.shape[:2] + (1,), np.float32)
        for i, (a, b) in enumerate(zip(path, path[1:])):
            u, v = b-a
            t = np.clip(((x-a[0])*u+(y-a[1])*v) / (u*u+v*v), 0., 1.)
            r2 = (x-a[0]-t*u)**2+(y-a[1]-t*v)**2
            taper = np.maximum(0., np.sin(np.pi * (i+t) / (len(points)-1)))
            ridge = np.maximum(ridge, np.exp(-r2 / width**2)*taper**.7)
        field += depth*ridge*np.clip((z-.04)*45, 0, 1)

    def export(self, name, target, grit=.00067):
        f = self.field
        rng = np.random.default_rng(767)
        if grit:
            # Fine mottling over broad, slightly asymmetric planes.
            for falloff, strength in ((1.5, .21), (4.9, .89)):
                q = gaussian_filter(rng.normal(size=f.shape).astype(np.float32), falloff)
                f += q * (grit * strength / q.std())
                del q
        gaussian_filter(f, .735, output=f)
        v, faces, _, _ = marching_cubes(f, level=0, allow_degenerate=False)
        if len(faces) > target:
            v, faces = fast_simplification.simplify(v.copy(), faces.copy(), target_count=target, agg=6)
        # Use derivatives of the original clay field after simplification.
        def sample(d):
            return map_coordinates(f, (v + np.array(d)).T, order=1, mode='nearest')
        n = np.stack([sample(e) - sample(-e) for e in np.eye(3)*1.27], axis=1)
        n /= np.maximum(.00001, np.linalg.norm(n, axis=1, keepdims=True))
        a, b, c = v[faces].transpose((1,0,2))
        orientation = np.einsum('ij,ij->i', np.cross(b-a,c-a), n[faces[:,0]])
        if np.sum(orientation) < 0:
            faces = np.ascontiguousarray(faces[:, ::-1])
        # Integrate a small hemisphere around every vertex. The result is
        # carried as vertex tint so the eye sockets and seams hold up close.
        obstruction = np.zeros(len(v))
        for i in range(48):
            y = (i + .5) / 24 - 1
            d = np.array([np.cos(i*2.39996)*np.sqrt(1-y*y),y,np.sin(i*2.39996)*np.sqrt(1-y*y)])
            hit = np.zeros(len(v), bool)
            for stride in (2.7, 5, 9, 15, 23, 36):
                hit |= sample(d*stride) < 0
            obstruction += hit * np.maximum(0., (n*d).sum(axis=1))
        ao = np.clip(1 - obstruction / 11.4, .114, 1)
        pos = v * self.pitch + self.start
        X, Y, Z = pos.T
        variation = np.clip(.87 + .087*np.sin(X*104+4*np.sin(Z*66)+2*np.sin(72*Y)) + .039*rng.normal(size=len(v)),.56,1)
        tint = np.stack((ao**.87, ao, ao**1.13),axis=1)*variation[:,None]
        if name in ('traveller','rogue','troll','cyclops'):
            # Transitions at the lip, cheek and jaw survive both compression
            # and the small projected size in a tarnished mirror.
            def blush(weight, rgb):
                tint[:] *= 1 + weight[:, None] * (np.array(rgb)-1)
            def patch(x,y,z,rx,ry,rz):
                return np.exp(-((np.abs(X)-x)/rx)**2-((Y-y)/ry)**2-((Z-z)/rz)**2)
        if name in ('traveller','rogue'):
            blush(patch(.052,-.026,.075,.027,.022,.026), (1.2,.86,.78))
            blush(patch(.003,-.097,.072,.077,.025,.074), (.48,.54,.66))
            blush(patch(.028,-.058,.085,.025,.011,.045), (.66,.72,.79))
            blush(patch(.007,-.066,.099,.019,.009,.015), (.92,.32,.38))
            blush(patch(.008,-.065,.099,.019,.003,.018), (.26,.086,.072))
            blush(patch(.011,-.037,.102,.005,.004,.011), (.34,.19,.16))
            blush(patch(.038,.023,.093,.031,.008,.022), (.49,.43,.46))
            np.clip(tint, 0, 1, out=tint)
        if name == 'rogue':
            blush(patch(.043,.009,.092,.021,.012,.026), (.69,.56,.52))
            blush(patch(.034,.032,.093,.022,.005,.022), (.34,.26,.24))
            blush(patch(.012,.048,.087,.025,.019,.014), (1.09,.92,.83))
        if name in ('cyclops','troll'):
            blush(patch(.121,-.011,.171,.065,.034,.053), (1.13,.75,.69))
            blush(patch(.031,-.032,.224,.062,.039,.035), (1.18,.77,.68))
            blush(patch(.066,-.107,.192,.087,.031,.043), (.84,.59,.56))
            blush(patch(.213,.024,.017,.087,.073,.022), (.92,.67,.44))
            blush(patch(.074,.042,.2,.049,.019,.041) if name == 'troll'
                  else patch(0,.082,.21,.072,.047,.053), (.64,.52,.5))
        np.clip(tint, 0, 1, out=tint)
        print(name, len(faces), 'triangles, limits', pos.min(axis=0).round(3), pos.max(axis=0).round(3), flush=True)
        here = Path(__file__).resolve().parent
        with TemporaryDirectory() as tmp:
            for attr, data in [('position',pos),('normal',n),('color',tint)]:
                data.astype('<f4').tofile(Path(tmp) / attr)
            faces.astype('<u4').tofile(Path(tmp) / 'indices')
            subprocess.run(['node', str(here/'compress.mjs'), tmp, name], check=True)


def skull(grid_only=False):
    f = Form([-.106,-.036,-.142], [.106,.239,.126],.00104)
    m, l = f.mass, f.line
    m(0,.143,-.026,.078,.079,.095)
    m(0,.127,.028,.069,.063,.061,.014)
    m(0,.08,.042,.049,.038,.039,.016)
    m(0,.057,.061,.04,.019,.026,.008)
    m(0,.033,.057,.042,.017,.029,.005)
    m(0,.022,.069,.026,.014,.014,.008)
    for d in (-1,1):
        m(d*.046,.092,.044,.021,.02,.03,.009)
        l([(d*.042,.084,.065,.014),(d*.065,.082,.03,.008),(d*.068,.093,-.007,.007)])
        l([(d*.058,.082,.01,.011),(d*.056,.048,.01,.012),(d*.048,.03,.034,.009),(d*.028,.027,.069,.011)],.009)
        m(d*.028,.136,.074,.031,.011,.018,.009,.073*d)
        m(d*.031,.112,.081,.022,.019,.031,.004,.12*d,True)
        m(d*.063,.121,.018,.017,.028,.029,.005,.085*d,True)
        l([(d*.01,.071,.078,.0075),(0,.099,.091,.004)],.002,True)
    m(0,.047,.09,.046,.009,.024,.002,cut=True)
    for i in range(-6,7):
        a = i*.181
        for h in (.044,.052):
            m(.037*np.sin(a),h,.039+.046*np.cos(a),.00345,.005,.0045,.0008)
    # The inventory and room shader ray march the same carved interior.
    # Store one byte per 3.12 mm sample, distance clamped to 8.5 cm.
    # The loader expands it before hardware trilinear interpolation.
    # WebGL 3D texture memory is contiguous in X, then Y, then Z.
    distances = f.field[::3, ::3, ::3]
    assert distances.shape == (69, 89, 87)
    encoded = np.rint(255 * np.clip(distances / .17 + .5, 0, 1)).astype('u1')
    target = Path(__file__).resolve().parents[2] / 'src/relic.bin'
    target.write_bytes(gzip.compress(encoded.T.tobytes(), compresslevel=9, mtime=0))
    if not grid_only:
        f.export('relic',5300,.00034)


def visage(giant=False):
    f = Form([-.397,-.262,-.241],[.397,.293,.303],.00264)
    m, l = f.mass,f.line
    m(0,.064,-.02,.176,.182 if giant else .162,.172)
    m(0,.019,.06,.165,.146,.131,.039)
    m(0,-.076,.054,.138,.091,.136,.036)
    m(0,-.146,.089,.123,.063,.098,.027)
    m(0,-.167,.14,.096,.043,.066,.019)
    m(0,-.113,.146,.111,.041,.067,.019)
    m(0,-.069,.165,.081,.051,.048,.018)
    for d in (-1,1):
        m(d*.116,-.062,.052,.053,.094,.093,.032,d*.284)
        m(d*.121,-.01,.131,.055,.057,.044,.019,d*.36)
        m(d*.088,-.029,.165,.059,.027,.028,.013,d*.388)
        m(d*.134,-.089,.124,.026,.061,.039,.02,d*.041)
        m(d*.068,-.121,.17,.05,.047,.028,.022,d*.28)
        m(d*.125,-.109,.055,.045,.042,.061,.024)
        # Helix, lobule, bowl and ridge of the ear.
        m(d*.187,.023,.003,.039,.079,.029,.017,-d*.34)
        if not giant:
            l([(d*.164,.061,-.005,.046),(d*.237,.067,-.009,.036),(d*.302,.096,-.02,.016),(d*.356,.128,-.03,.003)],.012)
            l([(d*.18,-.032,.004,.025),(d*.236,.031,-.001,.029),(d*.311,.095,-.023,.01)],.009)
            l([(d*.185,.012,.036,.024),(d*.219,.052,.018,.029),(d*.278,.077,.002,.021),(d*.311,.099,-.004,.012)],.008,True)
            l([(d*.197,-.009,.016,.01),(d*.229,.036,.007,.008),(d*.269,.053,-.009,.004)],.004)
        else:
            m(d*.194,.029,.021,.022,.04,.015,.006,-d*.3,True)
        # Cheek folds and creases at either side of a compressed upper lip.
        l([(d*.054,-.04,.214,.011),(d*.082,-.073,.193,.012),(d*.097,-.121,.177,.007)],.008)
        l([(d*.052,-.047,.214,.005),(d*.078,-.079,.196,.006),(d*.09,-.121,.184,.003)],.003,True)
        l([(0,-.033,.197,.014),(d*.039,-.071,.201,.013),(d*.094,-.095,.18,.008)],.006)
        for j in range(3):
            f.crease([(d*.082,.018-j*.006),(d*.121,.007-j*.01),
                      (d*.158,-.008-j*.011)],.0029,.0043)
    # Bridge, tip, wings and nostrils.
    m(0,.023,.177,.04,.077,.047,.013,pitch=-.335)
    m(0,-.023,.214,.053,.037,.042,.011)
    for d in (-1,1):
        m(.042*d,-.03,.211,.028,.023,.028,.012)
        m(.031*d,-.044,.233,.016,.01,.019,.003,.19*d,True)
        m(.013*d,-.064,.212,.008,.016,.011,.006)
    # Brows and eyelids are sculpted around spheres added at runtime.
    if giant:
        m(0,.076,.177,.112,.081,.052,.018)
        for d in (-1,1):
            m(.066*d,.127,.177,.087,.033,.042,.023,.187*d)
        m(0,.072,.214,.059,.046,.058,.006,cut=True)
        m(0,.069,.224,.075,.041,.029,.009,cut=True)
        m(0,.081,.253,.055,.006,.026,.002,cut=True)
    else:
        for d in (-1,1):
            m(.071*d,.066,.177,.091,.03,.043,.019,.296*d)
            m(.078*d,.029,.174,.051,.028,.032,.01,.219*d)
            m(.074*d,.034,.205,.034,.017,.036,.004,.243*d,True)
            m(.123*d,.084,.16,.04,.016,.031,.011,-d*.236)
            l([(d*.009,.065,.206,.012),(d*.015,.104,.17,.012),(d*.032,.146,.106,.004)],.006)
    for j in range(3):
        y=(.178 if giant else .113)+j*.017
        f.crease([(-.104,y+.01),(-.047,y+.002),(.006,y),(.058,y+.004),
                  (.092,y+.014)],.0038,.0069-j*.0007)
    # The mouth bends around the muzzle. Lip and chin carry their own volume.
    ridge, slit = [], []
    for i in range(-6,7):
        u=i/6
        y=-.093-.019*u*u+.004*np.sin(6*u)
        z=.209-.038*u*u
        ridge.append((u*.113,y-.014,z,.012))
        slit.append((u*.112,y,z+.001,.0075+.004*(1-abs(u))))
    l(ridge,.008)
    l(slit,.004,True)
    m(.003,-.156,.206,.053,.005,.008,.004,-.044,True)
    # Old cut, running across one temple.
    f.crease([(-.137,.11),(-.118,.076),(-.115,.048),(-.104,-.013)],.0038,.01)
    f.export('cyclops' if giant else 'troll',29600,.00167)


def rogue():
    # Slender human head, placed inside the hood. The scarf hides the
    # jaw most of the time. Carve the lids against the two live eyeballs.
    f=Form([-.128,-.165,-.149],[.128,.176,.17],.00115)
    m,l=f.mass,f.line
    m(.001,.049,-.022,.084,.097,.1)
    m(0,.026,.033,.074,.076,.055,.013)
    m(0,-.032,.024,.069,.071,.055,.013)
    m(.003,-.078,.04,.047,.046,.045,.013)
    m(.002,-.101,.063,.033,.022,.026,.013)
    m(0,-.055,.077,.035,.026,.018,.011)
    m(.002,-.062,.093,.03,.007,.006,.003)
    m(0,-.065,.097,.031,.002,.005,.001,cut=True)
    for d in (-1,1):
        m(d*.08,.001,-.022,.016,.032,.018,.009,-d*.165)
        m(d*.052,-.007,.055,.024,.022,.024,.008,d*.287)
        m(.043*d,-.018,.064,.021,.016,.016,.006,d*.477)
        m(.047*d,-.051,.03,.021,.037,.032,.009,-d*.605)
        m(.05*d,.001,.077,.012,.011,.01,.004,d*.4,True)
        l([(.008*d,-.027,.085,.006),(.024*d,-.042,.085,.005),(.033*d,-.067,.078,.002)],.003)
        l([(.021*d,-.035,.092,.0025),(.031*d,-.056,.083,.002)],.002,True)
        # Stern brow and secondary fold beneath the eye.
        m(.033*d,.032,.074,.038,.013,.018,.009,.235*d)
        m(.034*d,.01,.08,.024,.013,.012,.004,.153*d)
        m(.033*d,.0106,.09,.014,.00597,.016,.0018,.148*d,True)
        f.crease([(.016*d,.002),(.036*d,-.0004),(.057*d,.006)],.0016,.0028)
        f.crease([(.046*d,.013),(.061*d,.014),(.071*d,.019)],.0014,.0022)
        f.crease([(.043*d,.012),(.055*d,.008),(.067*d,.006)],.0014,.0021)
        f.crease([(.007*d,.025),(.005*d,.041),(.009*d,.055)],.0016,.0027)
        m(d*.014,-.029,.096,.009,.007,.009,.004)
        m(d*.011,-.033,.103,.006,.005,.006,.003,cut=True)
    # A long, slightly crooked nose, high bridge and pinched nostrils.
    l([(0,.031,.081,.012),(-.003,-.002,.094,.011),(.001,-.024,.106,.012)],.008)
    m(.002,-.026,.105,.011,.012,.014,.005)
    f.crease([(.056,.057),(.052,.031),(.049,.017),(.04,-.012)],.00143,.005)
    for j in range(3):
        h=.057+.009*j
        f.crease([(-.051,h+.005),(-.02,h+.001),(.007,h),(.019,h+.003),(.04,h+.004)],
                 .0017,.00286-.0003*j)
    f.export('rogue',25300,.00041)


def traveller():
    """Human-scale portrait for the two silvered rooms.

    The origin is between the eyes. The brim, knitted scarf, leather straps,
    curls and eyes are separate pieces, so they can move with the view.
    """
    f=Form([-.116,-.153,-.148],[.116,.161,.144],.00102)
    m,l=f.mass,f.line
    # Vault, brow, temples and the planes of the face.
    m(.0004,.038,-.022,.084,.105,.099)
    m(.001,.033,.027,.078,.077,.063,.015)
    m(0,-.024,.018,.072,.065,.067,.013)
    m(.001,-.057,.025,.064,.048,.062,.013)
    m(0,-.08,.036,.05,.039,.057,.012)
    m(.001,-.094,.064,.032,.023,.034,.008)
    m(.0007,-.057,.079,.032,.025,.019,.011)
    # Broad upper lip, split at the centre. Lower lip sits under it.
    m(.001,-.068,.092,.024,.009,.008,.004)
    m(.001,-.079,.099,.022,.003,.005,.004,cut=True)
    for d in (-1,1):
        # Model the ear as a folded rim and bowl with a tragus.
        m(d*.081,-.011,-.011,.015,.032,.021,.006,-d*.22)
        m(d*.086,-.031,-.004,.009,.014,.013,.005)
        m(d*.095,-.004,-.011,.011,.022,.013,.003,-d*.31,True)
        m(d*.086,-.017,.004,.009,.009,.008,.004)
        l([(d*.093,-.026,-.01,.003),(d*.085,-.002,-.004,.004),
           (d*.088,.009,-.012,.003)],.002)
        m(.054*d,-.013,.055,.022,.025,.023,.01,d*.079)
        m(.045*d,-.021,.065,.023,.024,.019,.009,-d*.119)
        m(.055*d,-.049,.021,.016,.035,.032,.011,d*.11)
        m(.041*d,-.067,.034,.021,.043,.033,.009,-d*.632)
        # Eye socket. Leave enough thickness below for the lower lid.
        m(.034*d,.005,.087,.027,.018,.021,.005,d*.063,True)
        m(.034*d,.021,.083,.032,.011,.011,.005,-d*.098)
        m(.015*d,.016,.087,.012,.014,.011,.006,-d*.42)
        m(.033*d,-.011,.078,.024,.009,.01,.004,d*.081)
        m(.05*d,-.003,.076,.013,.013,.011,.005,d*.214)
        l([(.014*d,-.001,.084,.005),(.018*d,.007,.086,.005),
           (.034*d,.01,.088,.005),(.049*d,.005,.082,.005),
           (.051*d,-.001,.079,.004)],.002)
        l([(.017*d,-.001,.086,.0036),(.029*d,-.006,.088,.0038),
           (.042*d,-.005,.086,.004),(.052*d,.002,.079,.004)],.002)
        m(.033*d,.001,.09,.016,.0058,.009,.0018,.052*d,True)
        l([(.026*d,-.014,.088,.0013),(.046*d,-.014,.082,.0016),
            (.057*d,-.006,.075,.0013)],.0012,True)
        for j in range(3):
            l([(.048*d,.003-j*.002,.084,.0012),
              (.063*d,.006-j*.006,.068,.0018)],.0013,True)
        m(.006*d,.031,.091,.0019,.01,.005,.0013,-.19*d,True)
        m(.012*d,-.032,.095,.009,.008,.01,.005)
        m(.011*d,-.038,.103,.005,.004,.006,.002,cut=True)
        # Philtrum, lip and smile line.
        l([(.003*d,-.042,.096,.002),(.005*d,-.054,.097,.0038),
           (.012*d,-.061,.097,.0038),(.023*d,-.063,.091,.002)],.003)
        l([(.018*d,-.033,.092,.0018),(.029*d,-.056,.089,.0022),
           (.03*d,-.063,.086,.0013)],.002,True)
        l([(0,-.065,.102,.002),(.015*d,-.065,.1,.002),
           (.026*d,-.062,.09,.002)],.001,True)
    l([(.001,.024,.085,.011),(-.0006,.002,.092,.01),
       (.001,-.021,.102,.012),(.001,-.029,.106,.011)],.009)
    m(.0015,-.027,.107,.013,.012,.012,.005)
    f.export('traveller',24400,.000238)


def torso():
    f=Form([-.555,.647,-.346],[.555,1.94,.384],.0057)
    m,l=f.mass,f.line
    m(0,1.237,-.012,.358,.422,.215)
    m(0,1.054,.057,.3,.329,.212,.049)
    m(0,1.432,-.018,.448,.218,.222,.067)
    m(0,1.657,.033,.142,.209,.152,.053)
    for d in (-1,1):
        l([(d*.029,1.699,.018,.136),(d*.271,1.578,-.044,.117),(d*.406,1.511,-.011,.137)],.051)
        l([(d*.126,1.8,.052,.038),(d*.09,1.647,.139,.029),(d*.022,1.527,.185,.024)],.021)
        m(d*.205,1.433,.137,.207,.122,.124,.042,-.074*d)
        m(d*.243,1.473,-.157,.151,.125,.114,.034)
        for j in range(4):
            m(d*(.319-.014*j),1.336-j*.068,.077,.045,.085,.084,.028,-d*.681)
        for j in range(3):
            m(d*.072,1.253-j*.093,.205,.078,.064,.057+.007*j,.021,-d*.089)
        m(d*.188,1.067,.143,.089,.16,.075,.034,.277*d)
        l([(d*.012,1.566,.181,.01),(d*.183,1.59,.143,.018),(d*.312,1.574,.116,.009)],.016)
        m(d*.296,1.281,-.081,.094,.223,.097,.058,-.19*d)
    f.export('torso',13100,.0021)


def arm():
    f=Form([-.246,-.572,-.191],[.276,.222,.701],.00447)
    m,l=f.mass,f.line
    m(0,0,0,.167,.164,.178)
    l([(0,0,0,.131),(.117,-.341,.066,.104),(.129,-.344,.103,.116),(.074,-.439,.441,.069)],.029)
    m(.055,-.172,.109,.132,.191,.112,.044,.371)
    m(.045,-.161,-.051,.119,.166,.095,.038,.21)
    m(.123,-.351,.196,.132,.122,.187,.04,pitch=-.192)
    l([(.161,-.319,.119,.084),(.192,-.356,.217,.051),(.146,-.423,.422,.025)],.025)
    l([(.129,-.219,.178,.01),(.181,-.274,.17,.009),(.199,-.309,.258,.009),(.136,-.411,.381,.004)],.005)
    f.export('arm',6500,.0015)


def fist():
    f=Form([-.159,-.143,-.158],[.162,.156,.166],.0019)
    m,l=f.mass,f.line
    m(.011,0,-.044,.088,.106,.062)
    m(.039,0,.006,.065,.082,.052,.024)
    for j in range(4):
        y=.068-.042*j
        z=.071-.0055*j
        l([(.055,y,-.013,.031),(.061,y,z-.027,.029),(.011,y,z,.024),(-.037,y,z-.013,.022),(-.062,y,z-.043,.017)],.008)
        m(.081,y,z-.023,.019,.021,.023,.005)
    l([(-.027,.022,-.056,.048),(-.068,.053,-.029,.032),(-.084,.043,.013,.03),(-.06,.01,.059,.022)],.015)
    f.export('fist',6100,.00073)




def grasp():
    """Raised skeletal hand in the gesture of warding off a bright light."""
    f = Form([-.111,-.079,-.052],[.086,.242,.113],.00074)
    m,l = f.mass,f.line
    m(.004,.012,.001,.031,.055,.023)
    m(.004,.059,-.002,.041,.052,.014,.007)
    m(-.014,.04,.011,.02,.038,.016,.011,.29)
    for i in range(4):
        base=.0206*(i-1.47)
        end=base*1.96
        length=[.104,.119,.108,.089][i]
        h=[.098,.103,.099,.091][i]
        tip=[.032,.026,.04,.047][i]
        l([(.49*base,.002,-.01,.011),(base,h,-.006,.012),
           (.57*base+.43*end,h+.49*length,-.006,.0094),
           (.32*base+.68*end,h+.81*length,.007,.0076),
           (end,h+length,tip,.0056)],.004)
        for j in range(2):
            m(base,h-.005+j*.002,-.009,.011,.011,.01,.003)
        l([(.27*base,.002,-.02,.003),(base,h,-.016,.004)],.002)
        l([(base*.76,.039,.001,.008),(base,h-.004,.006,.0085)],.004)
    l([(-.016,.021,.011,.021),(-.036,.049,.013,.015),
       (-.059,.075,.027,.011),(-.071,.092,.057,.008)],.006)
    f.export('grasp',6960,.00023)



def wraith():
    """Emaciated cheeks, a high brow and open mouth. The head turns
    independently of the shroud when the bell sounds in the antechamber."""
    f=Form([-.102,-.16,-.141],[.102,.149,.155],.00106)
    m,l=f.mass,f.line
    m(0,.045,-.019,.081,.093,.1)
    m(0,.032,.036,.071,.066,.061,.016)
    m(0,-.029,.025,.061,.082,.057,.016)
    m(0,-.073,.036,.05,.046,.051,.012)
    m(0,-.106,.07,.031,.023,.026,.009)
    # The nose is a ridge across the two deep orbits.
    l([(0,.046,.085,.009),(0,.018,.103,.011),(0,-.012,.126,.009)],.008)
    m(0,-.016,.121,.012,.011,.014,.004)
    for d in (-1,1):
        m(.011*d,-.018,.109,.009,.009,.011,.004)
        m(.01*d,-.023,.116,.005,.005,.012,.002,cut=True)
        l([(.054*d,.013,.062,.015),(.069*d,-.002,.051,.011),
           (.061*d,-.041,.012,.008)],.009)
        l([(.012*d,-.007,.093,.007),(.046*d,-.002,.075,.016),
           (.065*d,.002,.041,.011)],.006)
        l([(.017*d,-.023,.082,.011),(.036*d,-.038,.068,.009),
           (.036*d,-.077,.063,.011)],.007)
        l([(.056*d,-.024,.011,.012),(.046*d,-.084,.029,.009),
           (.02*d,-.105,.07,.011)],.007)
        m(.06*d,-.047,.064,.019,.041,.025,.006,angle=.162*d,cut=True)
        m(.033*d,.044,.08,.036,.011,.021,.005,angle=-d*.223)
        m(.032*d,.022,.092,.026,.019,.029,.004,angle=.076*d,cut=True)
        l([(.019*d,.047,.103,.002),(.015*d,.064,.092,.001),
           (.006*d,.084,.077,.001)],.002,True)
        m(.079*d,-.004,.001,.012,.028,.014,.007,-d*.28)
        m(.086*d,-.002,.015,.008,.019,.014,.003,-d*.28,True)
    for i in range(3):
        a=.061+i*.011
        l([(-.041,a-.006,.078-i*.008,.002),(0,a+.003,.093-i*.006,.0021),
           (.043,a-.006,.078-i*.008,.001)],.0014,True)
    lips=[]
    for i in range(25):
        theta=i*np.pi/12
        a,b=np.sin(theta),np.cos(theta)
        lips.append((.024*a,-.065+.034*b,.084+.009*b-.006*a*a,.007))
    l(lips,.005)
    m(0,-.064,.084,.022,.03,.037,.003,cut=True)
    for i in range(-4,5):
        x=i*.0047
        ramp=.006*(i/4.)**2
        m(x,-.037-ramp,.084-1.27*ramp,.0024,.0055,.004,.001)
        m(x,-.091+ramp,.08-1.27*ramp,.0024,.005,.004,.001)
    f.export('wraith',14800,.00034)



def glove(upright=False, striking=False):
    """Sculpt around the bail and the wider torch shaft in two poses.

    Local axes run along the bail, up and towards the eye. Both meshes meet
    the same wrist at x = 82 mm. The joints are closer on the little finger
    and the fingertips finish under the thumb, clear of the light source.
    """
    f = Form([-.07,-.071,-.072], [.149,.096,.078], .00061)
    def pad(center, dimensions, blend=7, angle=0., pitch=0.):
        f.mass(*(a*.001 for a in (*center, *dimensions, blend)),angle,pitch=pitch)
    def fold(profile, join=3, cut=False):
        f.line([[v*.001 for v in dot] for dot in profile],join*.001,cut)
    if striking:
        # Index and thumb meet on the flat sides of the splint. At y=23
        # the shaft is between z=11 and 15. Curl the remaining fingers
        # individually, bending first at the knuckles and then at the tips.
        pad((36, 0, -13), (42, 42, 20), 10)
        pad((39, 1, 12), (35, 40, 18), 9)
        pad((66, 1, 0), (34, 36, 30), 13)
        pad((93, 0, 0), (31, 31, 30), 8)
        fold([(41,28,-16,16), (7,33,-22,13), (-23,32,-18,12),
              (-42,27,-11,11), (-48,23,1,10.2)], 4)
        pad((-46,25,-1), (12,10.2,10.6), 3)
        fold([(-25,42,-14,1),(-20,43,-18,1),(-20,40,-26,1)], 1, True)
        fold([(57,1,12,25),(25,14,24,19),(-5,22,31,15),
              (-33,23,25,12),(-43,22,26,10.9)],5)
        pad((-41,22,26),(14.1,10.6,11.5),4)
        fold([(-24,29,36,1.1),(-18,24,39,1.2),(-21,15,36,1)],.8,True)
        for i in range(3):
            y, r = 9-i*20, 10.8-.5*i
            tip = -18+i*i*2.4
            fold([(37,y,-17,r+4), (6,y,-29+i*2,r+1),
                  (tip,y,-20,r), (tip-7,y-2,2,r-.5), (tip+5,y-2,18,r-.8),
                  (tip+20,y-3,19,r-1)], 3)
            fold([(tip-6,y+7,14,1.2), (tip-9,y,16,1.2), (tip-7,y-7,13,1.1)],1,True)
        f.export('match-grip',12000,.00023)
        return
    if upright:
        pad((43,0,-16),(40,43,21),10)
        pad((31,2,16),(31,39,21),12)
        pad((67,1,0),(32,35,30),13)
        pad((90,0,0),(30,31,30),9)
        for j in range(4):
            y = 31-20.9*j
            r = 10.9-.24*j
            h = 4 if j==3 else 0
            fold([(41,y,-17,r+4),(8,y,-30+h,r+1),(-23+h,y,-20,r),
                  (-31+h,y-1,5,r-.32),(-19,y-1,23,r-.4),(-6-h,y-1,26,r-.9)])
            pad((-27+h,y,-14),(7,r,10),3)
            fold([(-29+h,y-7,15,1.1),(-32+h,y,18,1.2),(-30+h,y+7,14,1.3)],1,True)
        fold([(60,6,11,26),(27,30,21,17),(8,29,34,14),
              (-10,15,40,13),(-23,2,34,12)],6)
        pad((-21,5,32),(14,13,13),4)
        fold([(-19,5,46,1.2),(-13,11,53,1.2),(-5,23,51,1.2)],1,True)
        f.export('torch-grip',11900,.00026)
        return

    # Heel of the hand and the leather gathered across the palm.
    pad((89,37,-7),(33,30,31),9)
    pad((61,40,-7),(35,31,34),9)
    pad((24,31,-12),(53,26,27),11,.19)
    pad((1,25,3),(46,16,21),9,.05)
    for j in range(4):
        x = -32+21.4*j
        y = -1.9*(j-1.44)**2
        r = 11.3-.39*j
        shift = 1.37*(j-1.52)
        fold([(x+19,37+y,-16,r+6),(x+3,22+y,-22,r+3),(x+shift,-2+y,-20,r),
              (x+shift,-20+y,-5,r),(x,-19+y,12,r-.4),(x+1,1+y,18,r-.8)],3.2)
        pad((x+shift,-19+y,4),(r,11,11),3)
        # Two leather folds on the curved part of the finger.
        for offset in (0,3):
            fold([(x-7,-23+y+offset,19.6,1.1),(x,-22+y+offset,21.6+offset*.53-j*.45,1.4),
                  (x+6,-24+y+offset,18.8,1.3)],.85,True)
    # Thumb crossing the first two fingers.
    fold([(48,39,3,23),(18,33,19,20),(-13,32,23,17),(-34,21,24,14),
          (-30,5,32,13),(-19,-6,33,11.6)],6)
    pad((-21,-3,32),(12,13,12),3)
    fold([(-39,17,35,1.2),(-35,12,43.4,1.2),(-29,1,45.3,1.1),(-21,-8,44.5,1.1)],1,True)
    fold([(-41,11,36,1.5),(-35,8,43,1.1),(-34,6,45,1.1)],1,True)
    fold([(20,30,40,1.4),(26,29,38,1.6),(36,21,32,1.5),(51,18,23,1.7)],.96,True)
    f.export('lamp-grip',11900,.00027)



def bat():
    # Large leaf-nosed bat. The pinnae, tragus, zygomatic arch, split
    # nose-leaf, eyelids and creases are one continuous clay surface.
    f=Form([-.387,-.217,-.22],[.387,.493,.384],.00303)
    m,l=f.mass,f.line
    m(0,.028,-.009,.173,.158,.162)
    m(0,-.082,.067,.124,.096,.131,.021)
    m(0,-.048,.154,.109,.087,.102,.02)
    m(0,-.137,.129,.078,.049,.098,.013)
    m(0,.023,.212,.04,.099,.049,.011)
    m(0,.079,.215,.028,.073,.021,.01,pitch=-.21)
    for d in [-1,1]:
        # Tall, faceted ears with turned rims and an inset concha.
        m(d*.196,.232,-.015,.096,.204,.049,.018,-.424*d)
        l([(d*.198,.245,-.026,.078),(d*.281,.382,-.036,.043),
           (d*.333,.453,-.081,.009)],.026)
        m(d*.206,.247,.027,.076,.177,.045,.013,-d*.44,True,pitch=-.1)
        for i in range(6):
            t=i*.024
            l([(d*(.163+t*.226),.116+t,.017,.012),(d*(.216+t*.412),.14+t,-.008,.008),
               (d*(.238+t*.511),.213+t,.017,.005)],.005)
        l([(d*.127,.058,.043,.046),(d*.149,.131,.061,.031),
           (d*.143,.212,.058,.009)],.011)
        m(d*.132,-.016,.086,.059,.089,.083,.02,-.23*d)
        l([(d*.023,.057,.138,.032),(d*.121,.098,.118,.042),
           (d*.154,.071,.082,.024)],.014)
        m(d*.088,.035,.157,.057,.044,.052,.009,.247*d,True)
        l([(d*.032,.028,.155,.012),(d*.079,-.004,.17,.015),
           (d*.129,.017,.13,.012)],.005)
        m(d*.056,-.072,.202,.063,.046,.055,.011,.179*d)
        m(d*.031,-.018,.251,.041,.045,.039,.009,-.36*d)
        m(d*.035,-.008,.278,.019,.025,.031,.004,-.58*d,True)
        l([(d*.01,-.051,.266,.021),(d*.079,-.023,.245,.012),
           (d*.086,.027,.226,.006)],.005)
        for i in range(3):
            height=.021*i
            l([(d*.098,-.009-height,.173,.012),(d*.154,-.023-height,.135,.01),
               (d*.167,-.033-height,.094,.006)],.004)
        m(d*.043,-.062,.254,.009,.008,.011,.003)
        m(d*.071,-.073,.248,.009,.007,.011,.003)
    m(0,-.117,.196,.093,.029,.092,.006,cut=True)
    l([(0,-.052,.269,.006),(0,-.093,.249,.005)],.005,True)
    f.export('bat',19000,.00104)



if __name__ == '__main__':
    models={'traveller':traveller,'rogue':rogue,'bat':bat,'relic':skull,'troll':visage,'cyclops':lambda:visage(True),'torso':torso,'arm':arm,'fist':fist,
            'wraith':wraith,'grasp':grasp,'lamp-grip':glove,'torch-grip':lambda:glove(True),
            'match-grip':lambda:glove(striking=True)}
    for name in sys.argv[1:] or models:
        models[name]()
