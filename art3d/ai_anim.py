"""
Frame animation for a foe, from a one-character sprite sheet (art3d/ai/anim/<sheet>.png): rows of frames on a flat
grey background with a dashed ground line under each row (the layout ChatGPT/Gemini give for "walk / attack / hit /
death rows"). Each frame is cut out (the ground line and any watermark dropped, a loose piece such as a dropped sword
kept with its frame), inked like the other painted foes, and packed into
client/src/assets/painted/anim/<kind>.webp + .json; painted.ts plays the clips.

    python3 art3d/ai_anim.py            (every entry in ANIMS)

An entry: the sheet, the foe kind it animates, its standing height in game px, which way it faces in the sheet, and
which frames of which row make each clip (idle, walk, attack, hit, death) with their frames per second.
"""

import json
import os
import sys

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ai_foes import outline  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
DST = os.path.join(HERE, '..', 'client', 'src', 'assets', 'painted', 'anim')
SS = 3  # atlas px per game px
INK = 2

def std(sheet, h, right=True, attack_row=1, hit=None, death_row=3, fps=(11, 12, 6, 9)):
    """A sheet in the usual layout: row 0 walk (or fly), row 1 attack, row 2 hit, row 3 death."""
    return {
        'sheet': sheet,
        'h': h,
        'right': right,
        'clips': {
            'idle': {'row': 0, 'frames': [0], 'fps': 1},
            'walk': {'row': 0, 'frames': 'all', 'fps': fps[0]},
            'attack': {'row': attack_row, 'frames': 'all', 'fps': fps[1]},
            'hit': hit or {'row': 2, 'frames': 'all', 'fps': fps[2]},
            'death': {'row': death_row, 'frames': 'all', 'fps': fps[3]},
        },
    }


def walk_only(sheet, row, h, right=True):
    """Only a walk row (a mixed sheet): the walk plays; attacks and deaths stay the old way."""
    return {'sheet': sheet, 'h': h, 'right': right, 'clips': {
        'idle': {'row': row, 'frames': [0], 'fps': 1},
        'walk': {'row': row, 'frames': 'all', 'fps': 10},
    }}


ANIMS = {
    # the red knight: the sword-and-shield foe (gadadhar's spin is his whirling sword attack)
    'gadadhar': {
        'sheet': 'knight.png',
        'h': 56,
        'right': True,
        'clips': {
            'idle': {'row': 0, 'frames': [0], 'fps': 1},
            'walk': {'row': 0, 'frames': list(range(1, 10)), 'fps': 11},
            'attack': {'row': 1, 'frames': list(range(8)), 'fps': 14},
            'hit': {'row': 2, 'frames': [0, 1], 'fps': 6},
            'death': {'row': 3, 'frames': list(range(7)), 'fps': 9},
        },
    },
    'spitter': std('plant.png', 34),
    'lantern': std('golemancer.png', 44),
    'chakri': std('automaton.png', 54),
    'netter': std('dryad.png', 54),
    'slinger': std('reaper-teal.png', 54),
    'pret': std('reaper-green.png', 52),
    # no labels, attack and hit share row 1
    'mayavi': {**std('necromancer.jpg', 54, death_row=2), 'clips': {
        'idle': {'row': 0, 'frames': [0], 'fps': 1},
        'walk': {'row': 0, 'frames': 'all', 'fps': 10},
        'attack': {'row': 1, 'frames': [0, 1, 2, 3, 4, 5], 'fps': 11},
        'hit': {'row': 1, 'frames': [6, 7], 'fps': 6},
        'death': {'row': 2, 'frames': 'all', 'fps': 9},
    }},
    'serpent': walk_only('mixed.png', 0, 34),
    'imp': walk_only('mixed.png', 1, 40),
    'treant': walk_only('mixed.png', 6, 54),
}


def cut_rows(path):
    """[[(rgba frame cut to its figure, feet on its bottom edge), ...] per row]"""
    im = Image.open(path).convert('RGB')
    a = np.array(im).astype(int)
    bg = np.median(a[:6, :6].reshape(-1, 3), axis=0)
    fg = np.abs(a - bg).sum(2) > 30
    grey = (np.abs(a[..., 0] - a[..., 1]) + np.abs(a[..., 0] - a[..., 2]) < 14) & (a.sum(2) / 3 < 135)
    # long straight ground lines across the sheet (a row with a run of plain grey far longer than any figure)
    gc = (grey & fg).sum(1)
    H, W = grey.shape
    for y in range(H):
        r = grey[y] & fg[y]
        if r.sum() < 250:
            continue
        d = np.diff(np.concatenate([[0], r.astype(np.int8), [0]]))
        long_run = (np.nonzero(d == -1)[0] - np.nonzero(d == 1)[0]).max(initial=0) > 250
        # or a thin full-width line broken by the feet standing on it: far fuller than the rows 4 above and below
        thin = gc[y] > 0.45 * W and gc[max(0, y - 4)] < 0.5 * gc[y] and gc[min(H - 1, y + 4)] < 0.5 * gc[y]
        if long_run or thin:
            g2 = (np.abs(a[..., 0] - a[..., 1]) + np.abs(a[..., 0] - a[..., 2]) < 18) & (a.sum(2) / 3 < 150)
            fg[max(0, y - 3) : y + 4] &= ~g2[max(0, y - 3) : y + 4]
    # text labels ("WALK CYCLE"): small dark letters at the left of a row's top
    lab0, n0 = ndi.label(fg)
    for i, sl in enumerate(ndi.find_objects(lab0)):
        if sl and sl[0].stop - sl[0].start <= 24 and sl[1].stop - sl[1].start <= 30:
            m = lab0[sl] == i + 1
            px = a[sl][m]
            if (px.mean() < 110) and (np.abs(px[:, 0] - px[:, 2]).mean() < 20):
                fg[sl] &= ~m
        elif sl and sl[0].stop - sl[0].start <= 26:
            # a whole word glued together: short, dark and colourless
            m = lab0[sl] == i + 1
            px = a[sl][m]
            if px.mean() < 100 and np.abs(px[:, 0] - px[:, 2]).mean() < 12 and np.abs(px[:, 0] - px[:, 1]).mean() < 12:
                fg[sl] &= ~m
    rows = fg.sum(1)
    grey = (np.abs(a[..., 0] - a[..., 1]) + np.abs(a[..., 0] - a[..., 2]) < 14) & (a.sum(2) / 3 < 135)
    bands, y = [], 0
    while y < len(rows):
        if rows[y]:
            s = y
            while y < len(rows) and rows[y]:
                y += 1
            # the ground line: the bottom rows of the band, far fuller than the feet just above them
            e = y - 1
            while e > s + 8 and rows[e] > 1.6 * rows[e - 6]:
                e -= 1
            ground = e + 1
            fg[ground - 2 : y + 1] &= ~grey[ground - 2 : y + 1]
            fg[ground : y + 1] = False
            bands.append((s, ground))
        y += 1
    bands = [b for b in bands if b[1] - b[0] > 40]
    lab, n = ndi.label(fg)
    idx = range(1, n + 1)
    sizes = ndi.sum(fg, lab, idx)
    val = ndi.mean(a.sum(2) / 3, lab, idx)
    col = ndi.maximum(np.abs(a[..., 0] - a[..., 2]) + np.abs(a[..., 0] - a[..., 1]), lab, idx)
    objs = ndi.find_objects(lab)
    solid = ndi.binary_erosion(fg, iterations=1)
    out = []
    for y0, y1 in bands:
        # pieces in this band; a pale colourless one is a watermark
        comps = [
            i
            for i in range(n)
            if objs[i]
            and y0 <= (objs[i][0].start + objs[i][0].stop) / 2 < y1
            and sizes[i] >= 40
            and not (val[i] > 150 and col[i] < 30)
        ]
        cores = sorted([i for i in comps if sizes[i] >= 2000], key=lambda i: objs[i][1].start)
        groups = {c: [c] for c in cores}
        for i in comps:
            if i in groups:
                continue
            cx = (objs[i][1].start + objs[i][1].stop) / 2

            def dist(c, cx=cx):
                s0, s1 = objs[c][1].start, objs[c][1].stop
                return 0 if s0 <= cx <= s1 else min(abs(cx - s0), abs(cx - s1))

            groups[min(cores, key=dist)].append(i)
        masks = []
        for c in cores:
            m = np.isin(lab, [g + 1 for g in groups[c]]) & solid
            xs = np.nonzero(m.any(0))[0]
            masks.append((m, xs.min(), xs.max() + 1))
        # frames glued together (a staff swung into the next frame): cut at the emptiest columns
        wid = sorted(x1 - x0 for _, x0, x1 in masks)
        med = wid[len(wid) // 2] if wid else 0
        split = []
        for m, x0, x1 in masks:
            k = round((x1 - x0) / med) if med else 1
            if k < 2 or (x1 - x0) < 2.4 * med:
                split.append(m)
                continue
            col = m[y0:y1].sum(0).astype(float)
            cuts, step = [], (x1 - x0) / k
            for j in range(1, k):
                c0 = int(x0 + step * j - step * 0.3)
                c1 = int(x0 + step * j + step * 0.3)
                cuts.append(c0 + int(np.argmin(col[c0:c1])))
            edges = [x0] + cuts + [x1]
            for j in range(k):
                part = np.zeros_like(m)
                part[:, edges[j] : edges[j + 1]] = m[:, edges[j] : edges[j + 1]]
                split.append(part)
        # specks left over (a spark, a stray letter): far smaller than the row's figures
        areas = [int(m.sum()) for m in split]
        big = sorted(areas)[len(areas) // 2] if areas else 0
        split = [m for m, ar in zip(split, areas) if ar >= 0.25 * big]
        row = []
        for m in split:
            ys, xs = np.nonzero(m)
            if not len(xs):
                continue
            x0, x1, t = xs.min(), xs.max() + 1, ys.min()
            al = Image.fromarray((m[t:y1, x0:x1] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.5))
            fr = im.crop((x0, t, x1, y1)).convert('RGBA')
            fr.putalpha(al)
            row.append(fr)
        out.append(row)
    return out


def anchor_x(fr):
    """Where the body is: the middle of the upper half's pixels (a sword held out does not pull it)."""
    al = np.array(fr.getchannel('A')) > 100
    top = al[: max(1, al.shape[0] // 2)]
    xs = np.nonzero(top)[1] if top.any() else np.nonzero(al)[1]
    return float(np.median(xs))


def main():
    os.makedirs(DST, exist_ok=True)
    for kind, spec in ANIMS.items():
        rows = cut_rows(os.path.join(HERE, 'ai', 'anim', spec['sheet']))
        idle = rows[spec['clips']['idle']['row']][spec['clips']['idle']['frames'][0]]
        k = spec['h'] * SS / idle.height  # atlas px per sheet px
        frames, clips, cache = [], {}, {}
        for name, c in spec['clips'].items():
            ids = []
            for fi in range(len(rows[c['row']])) if c['frames'] == 'all' else c['frames']:
                key = (c['row'], fi)
                if key not in cache:
                    fr = rows[c['row']][fi]
                    ax = anchor_x(fr)
                    if name == 'death':
                        ax = fr.width / 2
                    big = fr.resize((max(1, round(fr.width * k)), max(1, round(fr.height * k))), Image.LANCZOS)
                    cache[key] = len(frames)
                    frames.append((outline(big, INK), ax * k + INK))
                ids.append(cache[key])
            clips[name] = {'f': ids, 'fps': c['fps']}
        # shelf-pack
        W, x, y, shelf, place = 1024, 0, 0, 0, []
        for im, _ in frames:
            if x + im.width > W:
                x, y, shelf = 0, y + shelf + 2, 0
            place.append((x, y))
            x += im.width + 2
            shelf = max(shelf, im.height)
        atlas = Image.new('RGBA', (W, y + shelf), (0, 0, 0, 0))
        meta = []
        for (im, ax), (px, py) in zip(frames, place):
            atlas.alpha_composite(im, (px, py))
            meta.append([px, py, im.width, im.height, round(ax, 1), im.height - INK])
        atlas.save(os.path.join(DST, kind + '.webp'), 'WEBP', quality=90, method=6)
        json.dump(
            {'ss': SS, 'right': spec['right'], 'frames': meta, 'clips': clips},
            open(os.path.join(DST, kind + '.json'), 'w'),
            separators=(',', ':'),
        )
        print(kind, len(frames), 'frames', atlas.size, os.path.getsize(os.path.join(DST, kind + '.webp')) // 1024, 'KB')


if __name__ == '__main__':
    main()
