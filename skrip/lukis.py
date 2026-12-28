"""Lukis semua aset pixel art ClaimQuest. Jalankan: python3 skrip/lukis.py (perlu Pillow)."""
import math, os, random
from PIL import Image, ImageDraw
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'aset')
N = (16, 22, 48, 255)
def h(s): return tuple(int(s[i:i+2], 16) for i in (1, 3, 5)) + (255,)
def baru(w, t, c=(0, 0, 0, 0)): i = Image.new('RGBA', (w, t), c); return i, ImageDraw.Draw(i)
def garis(im, c=N):
    """Tambah garis luar 1px."""
    o = Image.new('RGBA', (im.width + 2, im.height + 2)); a = im.getchannel('A').point(lambda v: 255 if v else 0); s = Image.new('RGBA', im.size, c)
    for dx, dy in ((0, 1), (2, 1), (1, 0), (1, 2)): o.paste(s, (dx, dy), a)
    o.alpha_composite(im, (1, 1)); return o

def kereta():
    im, d = baru(62, 31); R, R2, R3, K = h('#e23b3b'), h('#b3212f'), h('#ff7a6b'), h('#8fd3f5')
    d.polygon([(14, 11), (21, 2), (44, 2), (52, 11)], fill=R); d.rectangle((3, 11, 58, 22), fill=R); d.rectangle((1, 13, 60, 21), fill=R)
    d.rectangle((1, 19, 60, 22), fill=R2); d.line((21, 2, 44, 2), fill=R3); d.line((4, 12, 56, 12), fill=R3)
    d.polygon([(18, 10), (23, 4), (31, 4), (31, 10)], fill=K, outline=N); d.polygon([(34, 10), (34, 4), (43, 4), (48, 10)], fill=K, outline=N)
    d.line((21, 9, 25, 5), fill=h('#e8faff')); d.line((37, 9, 41, 5), fill=h('#e8faff'))
    d.line((33, 11, 33, 20), fill=R2); d.line((16, 12, 16, 17), fill=R2); d.line((50, 12, 50, 17), fill=R2); d.rectangle((28, 14, 30, 14), fill=N); d.rectangle((46, 14, 48, 14), fill=N)
    d.rectangle((57, 14, 60, 16), fill=h('#ffe98a')); d.rectangle((1, 14, 3, 17), fill=h('#ffb03a')); d.rectangle((52, 20, 60, 22), fill=h('#d5dbe8')); d.rectangle((1, 20, 8, 22), fill=h('#d5dbe8'))
    for x in (14, 48):
        d.ellipse((x - 7, 15, x + 7, 29), fill=R2); d.ellipse((x - 6, 17, x + 6, 29), fill=N); d.ellipse((x - 3, 20, x + 3, 26), fill=h('#cfd6e4')); d.rectangle((x - 1, 22, x + 1, 24), fill=h('#7f8aa6'))
    return garis(im)
def asap(d, x, y):
    for a, b, r in ((0, 0, 4), (-7, 2, 3), (-13, 0, 2)): d.ellipse((x + a - r, y + b - r, x + a + r, y + b + r), fill=h('#ffffff'), outline=h('#aab6d3'))

def robot(gaya='senyum'):
    im, d = baru(54, 62); P, B, M = h('#f6f9ff'), h('#c3cde8'), h('#7fe3bd')
    d.line((27, 3, 27, 11), fill=N, width=2); d.ellipse((23, 0, 31, 7), fill=h('#ffda32'), outline=N)
    d.rounded_rectangle((8, 10, 46, 37), 9, fill=P, outline=N); d.rectangle((12, 34, 42, 36), fill=B)
    for x in (4, 45): d.rounded_rectangle((x, 18, x + 5, 29), 2, fill=M, outline=N)
    d.rounded_rectangle((13, 16, 41, 31), 5, fill=h('#1c2a5a'), outline=N); C = h('#8df0ff')
    for x in (19, 32):
        if gaya == 'senyum': d.arc((x - 1, 20, x + 5, 26), 180, 360, fill=C, width=1); d.point([(x - 1, 24), (x + 5, 24)], fill=C)
        else: d.rectangle((x, 20, x + 3, 25), fill=C)
    d.line((24, 27, 25, 28), fill=C); d.line((25, 28, 29, 28), fill=C); d.line((29, 28, 30, 27), fill=C); d.point([(17, 27), (37, 27)], fill=h('#ff9fb0'))
    d.rounded_rectangle((15, 38, 39, 54), 4, fill=P, outline=N); d.rectangle((17, 50, 37, 52), fill=B); d.rectangle((22, 42, 32, 48), fill=h('#ffda32'), outline=N); d.line((25, 45, 26, 46), fill=N); d.line((26, 46, 29, 43), fill=N)
    d.rounded_rectangle((8, 40, 14, 50), 3, fill=P, outline=N); d.rounded_rectangle((40, 34, 46, 46), 3, fill=P, outline=N)
    for x in (18, 29): d.rounded_rectangle((x, 54, x + 7, 60), 2, fill=B, outline=N)
    return im

def awan(im, x, y, s=1.0):
    d = ImageDraw.Draw(im); W, B = h('#ffffff'), h('#d6ecfb')
    for a, b, w, t in ((0, 6, 30, 5), (5, 3, 18, 5), (10, 0, 9, 5)): d.rectangle((x + a * s, y + b * s, x + (a + w) * s, y + (b + t) * s), fill=W)
    d.rectangle((x + 2 * s, y + 10 * s, x + 33 * s, y + 11 * s), fill=B)
def pokok(im, x, y, r, rnd, warna=('#1f7a3d', '#35a04a', '#6cc85a')):
    d = ImageDraw.Draw(im)
    for c, k, o in zip(warna, (1, .78, .4), (0, -.18, -.4)):
        for _ in range(7 if k == 1 else 6):
            a, q = rnd.random() * 6.28, rnd.random() * r * .7; q2 = r * k * .55; X, Y = x + math.cos(a) * q * k + r * o * .4, y + math.sin(a) * q * k + r * o
            d.ellipse((X - q2, Y - q2, X + q2, Y + q2), fill=h(c))
def belukar(im, x0, x1, y, r, rnd):
    x = x0
    while x < x1: pokok(im, x, y + rnd.randint(-2, 2), r + rnd.randint(-1, 2), rnd); x += r * 1.3
def palma(im, x, y, t):
    d = ImageDraw.Draw(im)
    for i in range(t):
        X = x + round(math.sin(i / t * 1.4) * t * .12); d.line((X - 2, y - i, X + 2, y - i), fill=h('#8a5a32') if i % 5 else h('#5f3a20')); d.point((X - 2, y - i), fill=h('#b98152')); d.point((X + 3, y - i), fill=N); d.point((X - 3, y - i), fill=N)
    cx, cy, L = X, y - t, t * .62
    for lap, c in ((1, N), (0, None)):
        for k, (a, g) in enumerate(((200, 1), (160, .8), (235, .8), (305, .8), (340, 1), (20, .8), (270, .55))):
            px, py = cx, cy
            for s in range(1, 15):
                u = s / 14; qx = cx + math.cos(math.radians(a)) * L * g * u; qy = cy + math.sin(math.radians(a)) * L * g * u + L * .5 * u * u
                w = 3.4 * math.sin(math.pi * min(1, u * .9 + .12)) + lap
                col = c or (h('#2c8f45') if k % 2 else h('#4fb653')); d.line((px, py, qx, qy), fill=col, width=max(1, round(w * 1.5)))
                if not lap and s % 3 == 0: d.line((qx, qy, qx, qy + w), fill=h('#1c6b36'))
                px, py = qx, qy
    for a, b in ((-3, 1), (2, 2)): d.ellipse((cx + a - 2, cy + b - 2, cx + a + 2, cy + b + 2), fill=h('#a86a35'), outline=N)
def raya(im, x, y, r):
    s, d = baru(r * 2 + 13, r * 2 + 13); c = r + 5
    for lap in (1, 0):
        for k in range(5):
            a = math.radians(k * 72 - 90); X, Y, q = c + math.cos(a) * r * .55, c + math.sin(a) * r * .55, r * .5
            d.ellipse((X - q - lap, Y - q - lap, X + q + lap, Y + q + lap), fill=N if lap else h('#f4699a') if k % 2 else h('#ff8db3'))
    d.ellipse((c - r * .28, c - r * .28, c + r * .28, c + r * .28), fill=h('#c22f63')); d.line((c, c, c + r * .7, c - r * .75), fill=h('#ffda32'), width=2); d.rectangle((c + r * .65, c - r * .95, c + r * .65 + 2, c - r * .95 + 2), fill=h('#ffb03a'))
    im.alpha_composite(s, (int(x - c), int(y - c)))
def bangunan(im, x, y, w, t, warna, rnd, tingkap):
    d = ImageDraw.Draw(im); a, b = warna; d.rectangle((x, y - t, x + w, y), fill=h(a)); d.rectangle((x + w - max(2, w // 4), y - t, x + w, y), fill=h(b))
    for Y in range(y - t + 3, y - 2, 4):
        for X in range(x + 2, x + w - 1, 3): d.point((X, Y), fill=h(tingkap)); d.point((X, Y + 1), fill=h(tingkap))
    d.rectangle((x, y - t, x + w, y), outline=h('#3d5b8f'))
def menara(im, x, y, t):
    d = ImageDraw.Draw(im); A, B, C, G = h('#dfe9f7'), h('#a9bfde'), h('#6f8fbf'), h('#33507f'); u = t / 100
    aras = ((0, .52, 9), (.52, .68, 8), (.68, .79, 6), (.79, .86, 4), (.86, .91, 2))
    for a, b, w in aras:
        w = max(1, round(w * u * 1.05)); y0, y1 = round(y - b * t), round(y - a * t); d.rectangle((x - w, y0, x + w, y1), fill=A); d.rectangle((x + w // 3, y0, x + w, y1), fill=B); d.line((x - w - 1, y0, x - w - 1, y1), fill=G); d.line((x + w + 1, y0, x + w + 1, y1), fill=G); d.line((x - w, y0, x + w, y0), fill=G)
        for Y in range(y0 + 2, y1, 3): d.line((x - w, Y, x + w, Y), fill=C)
        for X in range(x - w + 2, x + w, 4): d.line((X, y0 + 1, X, y1), fill=A)
    d.line((x, y - t, x, round(y - .9 * t)), fill=G); d.point((x, round(y - .96 * t)), fill=h('#ffffff'))
def kembar(im, x, y, t):
    j = round(t * .19); menara(im, x - j, y, t); menara(im, x + j, y, t); d = ImageDraw.Draw(im); Y = round(y - t * .42); G = h('#33507f')
    d.rectangle((x - j + round(t * .09), Y, x + j - round(t * .09), Y + 2), fill=h('#dfe9f7'), outline=G); d.line((x, Y + 3, x - j // 2, Y + j), fill=G); d.line((x, Y + 3, x + j // 2, Y + j), fill=G)
def kl(im, x, y, t):
    d = ImageDraw.Draw(im); G = h('#33507f'); d.rectangle((x - 1, y - t * .72, x + 1, y), fill=h('#dfe3ee')); d.line((x + 2, y - t * .72, x + 2, y), fill=G); d.line((x - 2, y - t * .72, x - 2, y), fill=G); d.line((x, y - t, x, y - t * .8), fill=h('#d64550'))
    Y = round(y - t * .78); d.polygon([(x - 7, Y + 3), (x - 4, Y + 8), (x + 4, Y + 8), (x + 7, Y + 3)], fill=h('#e06c7a'), outline=G); d.rectangle((x - 7, Y, x + 7, Y + 3), fill=h('#ffffff'), outline=G); d.polygon([(x - 4, Y - 1), (x, Y - 6), (x + 4, Y - 1)], fill=h('#d5ddec'), outline=G)
def papan(im, x, y, w, t):
    d = ImageDraw.Draw(im)
    for X in (x + 6, x + w - 8): d.rectangle((X, y + t, X + 2, y + t + 22), fill=h('#aab4c6'), outline=N)
    d.rounded_rectangle((x, y, x + w, y + t), 2, fill=h('#117a4b'), outline=N); d.rounded_rectangle((x + 2, y + 2, x + w - 2, y + t - 2), 1, outline=h('#ffffff'))
    # "KL" + anak panah, huruf 5x7
    F = {'K': ['10001', '10010', '10100', '11000', '10100', '10010', '10001'], 'L': ['10000'] * 6 + ['11111']}
    X = x + 7
    for c in 'KL':
        for r, b in enumerate(F[c]):
            for k, v in enumerate(b):
                if v == '1': d.point((X + k, y + t // 2 - 3 + r), fill=h('#ffffff'))
        X += 7
    Y = y + t // 2; d.line((X + 4, Y, X + 13, Y), fill=h('#ffffff')); d.line((X + 10, Y - 3, X + 13, Y), fill=h('#ffffff')); d.line((X + 10, Y + 3, X + 13, Y), fill=h('#ffffff'))

def langit(w, t, had):
    im, d = baru(w, t)
    for y in range(t): f = y / had; d.line((0, y, w, y), fill=h('#8fd0f7') if f < .3 else h('#a6dcfa') if f < .6 else h('#c3e9fc'))
    return im
def bukit(im, y, amp, c, f1, f2, x0=0):
    d = ImageDraw.Draw(im)
    for x in range(x0, im.width): Y = y - amp * (.5 + .3 * math.sin(x * f1) + .2 * math.sin(x * f2 + 2)); d.line((x, round(Y), x, y + 20), fill=h(c))
def jalan(im, y):
    d = ImageDraw.Draw(im); w, t = im.size
    d.rectangle((0, y, w, t), fill=h('#6b6f8c')); d.rectangle((0, y, w, y + 1), fill=h('#e9ecf5')); d.line((0, y + 2, w, y + 2), fill=h('#4d5170'))
    m = (y + t) // 2 + 2
    for x in range(-6, w, 34): d.rectangle((x, m, x + 18, m + 2), fill=h('#f4f0dc'))
    d.rectangle((0, y - 9, w, y - 5), fill=h('#dfe5f1')); d.line((0, y - 7, w, y - 7), fill=h('#9aa7c2')); d.line((0, y - 10, w, y - 10), fill=N); d.line((0, y - 4, w, y - 4), fill=N)
    for x in range(8, w, 26): d.rectangle((x, y - 11, x + 3, y), fill=h('#aab4c9'), outline=N)
CB = (('#f0cda6', '#d9a981'), ('#9fc3ea', '#7aa3d3'), ('#c5b6ea', '#a493d2'), ('#f3b8b8', '#dc9494'), ('#b7d8f3', '#8db7dd'))
def bandar(im, x0, x1, y, lo, hi, rnd):
    x = x0
    while x < x1: w = rnd.randint(9, 17); bangunan(im, x, y, w, rnd.randint(lo, hi), rnd.choice(CB), rnd, rnd.choice(('#4d74ad', '#fff3c4', '#e9f6ff'))); x += w + rnd.randint(-1, 5)

def sepanduk():
    rnd = random.Random(7); im = langit(400, 92, 70)
    for x, y, s in ((128, 14, 1), (172, 6, .8), (318, 8, 1), (92, 34, .6), (20, 6, .7)): awan(im, x, y, s)
    bukit(im, 66, 26, '#8db9dc', .021, .05); bukit(im, 68, 16, '#6fa7c4', .035, .08)
    bandar(im, 178, 330, 68, 14, 38, rnd); kl(im, 203, 68, 56); kembar(im, 252, 68, 66)
    belukar(im, 96, 405, 66, 8, rnd); belukar(im, -4, 100, 74, 7, rnd); jalan(im, 73)
    belukar(im, -6, 120, 90, 8, rnd)
    palma(im, 331, 72, 40); palma(im, 380, 74, 52); papan(im, 338, 34, 44, 15)
    raya(im, 14, 82, 10); raya(im, 112, 80, 11)
    c = kereta(); im.alpha_composite(c, (272, 59)); asap(ImageDraw.Draw(im), 265, 84)
    return im.convert('RGB')
def tegak():
    rnd = random.Random(11); im = langit(220, 170, 140)
    for x, y, s in ((8, 30, 1), (150, 12, 1), (92, 46, .7), (182, 60, .7)): awan(im, x, y, s)
    d = ImageDraw.Draw(im); d.ellipse((24, 6, 42, 24), fill=h('#ffda32'), outline=h('#f2a92c'))
    bukit(im, 120, 40, '#8db9dc', .03, .07); bukit(im, 122, 24, '#6fa7c4', .05, .09)
    bandar(im, 34, 210, 122, 20, 52, rnd); kembar(im, 108, 122, 98); kl(im, 168, 122, 84)
    belukar(im, -4, 224, 119, 9, rnd); jalan(im, 131); palma(im, 24, 130, 62); palma(im, 200, 131, 46); papan(im, 146, 92, 44, 15)
    c = kereta(); im.alpha_composite(c, (72, 122)); asap(d, 65, 148)
    belukar(im, -6, 34, 168, 8, rnd); belukar(im, 190, 226, 168, 8, rnd); raya(im, 14, 160, 9); raya(im, 206, 160, 9)
    return im.convert('RGB')
def lebar():
    """Latar log masuk untuk skrin lebar; dua kereta, KL di tepi supaya kad tak menutupnya."""
    rnd = random.Random(23); im = langit(900, 170, 140)
    for i in range(13): awan(im, 10 + i * 70, rnd.randint(6, 62), rnd.choice((.7, 1)))
    d = ImageDraw.Draw(im); d.ellipse((205, 10, 223, 28), fill=h('#ffda32'), outline=h('#f2a92c'))
    bukit(im, 120, 40, '#8db9dc', .021, .047); bukit(im, 122, 24, '#6fa7c4', .033, .06)
    bandar(im, 215, 700, 122, 14, 46, rnd); kembar(im, 296, 122, 98); kl(im, 594, 122, 84)
    belukar(im, -4, 904, 119, 9, rnd); jalan(im, 131)
    for x, t in ((40, 58), (130, 46), (236, 54), (690, 50), (800, 60), (870, 44)): palma(im, x, 131, t)
    papan(im, 640, 92, 44, 15); c = kereta()
    for x in (252, 612): im.alpha_composite(c, (x, 122)); asap(d, x - 7, 148)
    return im.convert('RGB')
def jalur():
    """Jalur kepala mudah alih."""
    rnd = random.Random(3); im = langit(220, 34, 30); awan(im, 10, 4, .6); awan(im, 150, 2, .7)
    bukit(im, 28, 18, '#8db9dc', .04, .09); bandar(im, 128, 190, 28, 8, 16, rnd); kembar(im, 170, 28, 26); belukar(im, -3, 224, 27, 5, rnd)
    d = ImageDraw.Draw(im); d.rectangle((0, 30, 220, 34), fill=h('#6b6f8c')); d.line((0, 30, 220, 30), fill=h('#e9ecf5')); return im.convert('RGB')

def ikon():
    K, B, C, G, M, P, U = h('#ffda32'), h('#2f6fdb'), h('#ef5350'), h('#5bbf6a'), h('#b8f6dc'), h('#ffffff'), h('#b9ccff'); o = {}
    def I(): return baru(26, 26)
    i, d = I(); d.rectangle((6, 11, 20, 22), fill=P, outline=N); d.polygon([(2, 12), (13, 2), (24, 12)], fill=C, outline=N); d.rectangle((11, 15, 15, 22), fill=B, outline=N); o['rumah'] = i
    i, d = I(); d.rectangle((4, 4, 21, 24), fill=P, outline=N); d.rectangle((9, 2, 16, 6), fill=K, outline=N)
    for y in (10, 14, 18): d.rectangle((7, y, 8, y + 1), fill=G); d.line((11, y, 18, y), fill=N)
    o['borang'] = i
    i, d = I(); d.polygon([(2, 10), (9, 7), (16, 10), (23, 7), (23, 21), (16, 24), (9, 21), (2, 24)], fill=h('#8fd98f'), outline=N); d.line((9, 8, 9, 20), fill=h('#5ea765')); d.line((16, 11, 16, 23), fill=h('#5ea765')); d.line((3, 19, 8, 15), fill=B); d.line((8, 15, 14, 18), fill=B); d.ellipse((13, 1, 22, 10), fill=C, outline=N); d.polygon([(14, 8), (21, 8), (17, 15)], fill=C); d.rectangle((16, 4, 18, 6), fill=P); o['peta'] = i
    i, d = I(); d.rounded_rectangle((1, 7, 24, 22), 2, fill=B, outline=N); d.rectangle((2, 11, 23, 13), fill=h('#1c2a5a')); d.rectangle((4, 16, 9, 19), fill=K); d.line((13, 18, 20, 18), fill=P); d.arc((14, 0, 24, 9), 200, 340, fill=K, width=2); o['tng'] = i
    i, d = I(); d.polygon([(5, 2), (20, 2), (20, 23), (18, 21), (15, 24), (12, 21), (9, 24), (7, 21), (5, 23)], fill=P, outline=N)
    for y in (7, 11, 15): d.line((8, y, 17 if y < 15 else 13, y), fill=N)
    o['resit'] = i
    i, d = I(); d.polygon([(5, 1), (16, 1), (21, 6), (21, 24), (5, 24)], fill=P, outline=N); d.line((16, 1, 16, 6), fill=N); d.line((16, 6, 21, 6), fill=N); d.rectangle((2, 13, 18, 20), fill=C, outline=N)
    for x in (5, 9, 13): d.line((x, 15, x, 18), fill=P); d.line((x, 15, x + 1, 15), fill=P)
    o['pdf'] = i
    i, d = I()
    for a in range(8): x, y = 13 + 9 * math.cos(a * math.pi / 4), 13 + 9 * math.sin(a * math.pi / 4); d.rectangle((x - 2, y - 2, x + 2, y + 2), fill=h('#9aa7c2'), outline=N)
    d.ellipse((5, 5, 21, 21), fill=h('#9aa7c2'), outline=N); d.ellipse((6, 6, 20, 20), fill=h('#9aa7c2')); d.ellipse((9, 9, 17, 17), fill=P, outline=N); o['gear'] = i
    i, d = I(); d.rectangle((3, 3, 15, 23), fill=P, outline=N); d.line((10, 13, 21, 13), fill=C, width=3); d.polygon([(19, 8), (25, 13), (19, 18)], fill=C); o['keluar'] = i
    i, d = I(); d.pieslice((1, 3, 24, 26), 180, 360, fill=P, outline=N); d.rectangle((1, 14, 24, 20), fill=P); d.line((1, 14, 1, 20), fill=N); d.line((24, 14, 24, 20), fill=N); d.line((1, 20, 24, 20), fill=N); d.arc((4, 6, 21, 23), 180, 270, fill=G, width=3); d.arc((4, 6, 21, 23), 270, 360, fill=K, width=3); d.line((12, 17, 18, 10), fill=C, width=2); d.rectangle((11, 15, 14, 18), fill=N); o['meter'] = i
    i, d = I(); d.rectangle((3, 8, 12, 23), fill=K, outline=N); d.rectangle((1, 4, 14, 8), fill=B, outline=N); d.rectangle((5, 11, 10, 15), fill=h('#8fd3f5'), outline=N); d.rectangle((13, 14, 25, 17), fill=P, outline=N)
    for x in (16, 21): d.rectangle((x, 15, x + 1, 16), fill=C)
    o['tol'] = i
    i, d = I(); G2 = h('#d5dbe8'); d.rectangle((7, 11, 9, 24), fill=G2, outline=N); d.rectangle((4, 2, 12, 11), fill=G2, outline=N); d.rectangle((6, 1, 7, 7), fill=(0, 0, 0, 0)); d.rectangle((9, 1, 10, 7), fill=(0, 0, 0, 0)); d.line((6, 7, 7, 7), fill=N); d.line((9, 7, 10, 7), fill=N); d.rectangle((18, 12, 20, 24), fill=G2, outline=N); d.ellipse((15, 1, 23, 13), fill=G2, outline=N); o['makan'] = i
    i, d = I(); d.rectangle((11, 18, 14, 25), fill=h('#9aa7c2'), outline=N); d.rounded_rectangle((3, 1, 22, 19), 3, fill=B, outline=N); d.rounded_rectangle((5, 3, 20, 17), 2, outline=P); d.rectangle((9, 5, 10, 15), fill=P); d.rectangle((9, 5, 15, 6), fill=P); d.rectangle((9, 10, 15, 11), fill=P); d.rectangle((15, 6, 16, 10), fill=P); o['parking'] = i
    i, d = I(); d.rectangle((1, 5, 3, 23), fill=h('#9a6a3a'), outline=N); d.rectangle((3, 14, 24, 19), fill=B, outline=N); d.rectangle((4, 10, 10, 14), fill=P, outline=N); d.rectangle((10, 11, 24, 15), fill=C, outline=N); d.rectangle((22, 19, 24, 23), fill=h('#9a6a3a'), outline=N); d.rectangle((17, 3, 21, 4), fill=K); d.line((21, 4, 17, 8), fill=K); d.rectangle((17, 8, 21, 9), fill=K); o['hotel'] = i
    i, d = I(); d.polygon([(13, 2), (16, 10), (24, 13), (16, 16), (13, 24), (10, 16), (2, 13), (10, 10)], fill=K, outline=N); d.rectangle((21, 2, 22, 5), fill=K); d.rectangle((20, 3, 23, 4), fill=K); o['bintang'] = i
    return o
def simpan(im, n, z=1): im.resize((im.width * z, im.height * z), Image.NEAREST).save(os.path.join(OUT, n), optimize=True)
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    simpan(sepanduk(), 'sepanduk.png'); simpan(tegak(), 'tegak.png'); simpan(lebar(), 'lebar.png'); simpan(jalur(), 'jalur.png'); simpan(kereta(), 'kereta.png'); simpan(robot(), 'robot.png'); simpan(robot('biasa'), 'robot-biasa.png')
    for n, i in ikon().items(): simpan(i, f'i-{n}.png')
    a = Image.new('RGBA', (72, 72), h('#ffda32')); d = ImageDraw.Draw(a); d.rectangle((0, 48, 72, 72), fill=h('#6b6f8c')); d.rectangle((0, 47, 72, 48), fill=N)
    for x in (4, 30, 56): d.rectangle((x, 60, x + 12, 62), fill=h('#ffffff'))
    a.alpha_composite(kereta(), (4, 24)); a.resize((576, 576), Image.NEAREST).resize((512, 512)).convert('RGB').save(os.path.join(OUT, '..', '..', 'public', 'ikon.png'), optimize=True)
