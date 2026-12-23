# Découpe les planches de Gemini (4 objets sur fond magenta) et les paysages, et écrit src/cat/pics.js.
# Utilisation, dans app/ : python3 scripts/art/cut.py <dossier des originaux> (demande Pillow, numpy et scipy)
# Chaque objet : [nom, largeur max, hauteur max] dans l'échelle des dessins (objets : ~30 de haut ; au sol : chat = 165).
import base64, io, json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

SRC = sys.argv[1]
SHEETS = {
    'objets-a': [('souris', 24, 21), ('cactus', 30, 35), ('livres', 32, 24), ('cadre', 26, 31)],
    'objets-b': [('lampe', 30, 33), ('bocal', 22, 29), ('radio', 34, 32), ('globe', 26, 33)],
    'objets-c': [('pendule', 32, 30), ('boule', 25, 32), ('maneki', 27, 36), ('aquarium', 38, 32)],
    'objets-d': [('laine', 38, 34), ('gamelle', 52, 34), ('coussin', 78, 54), ('griffoir', 54, 68)],
    'objets-e': [('plante', 84, 104), ('panier', 92, 58), ('lampadaire', 50, 154), ('arbre', 92, 148)],
}
# Les meubles : une planche par meuble, le même vu de 4 côtés (roomArt.js, VIEWS, dit lesquels). Tout ce qui est bleu
# (la couette, le tissu, le bois peint) est mis à part, en gris, pour prendre la couleur choisie dans le jeu.
FURN = {
    'bed:bois': 'lit-bois', 'bed:futon': 'lit-futon', 'bed:barreaux': 'lit-barreaux', 'bed:cabane': 'lit-cabane',
    'bed:baldaquin': 'lit-baldaquin', 'bed:nuage': 'lit-nuage', 'sofa:velours': 'canape-velours', 'sofa:angle': 'canape-angle',
    'sofa:griffe': 'canape-griffoir', 'sofa:club': 'fauteuil-club', 'sofa:chesterfield': 'chesterfield', 'store:classique': 'commode',
}
LANDS = ['jardin', 'foret', 'ferme', 'montagne', 'mer', 'noel', 'paris', 'chine', 'ville', 'neige']
load = lambda n: Image.open(os.path.join(SRC, f'newday-{n}.png')).convert('RGB')

def webp(im, q):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, alpha_quality=90)
    return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()

def cut(im, items):
    """Les 4 objets d'une planche, détourés, dans l'ordre de lecture."""
    a = np.asarray(im).astype(np.float32)
    bg = np.median(np.concatenate([a[:8].reshape(-1, 3), a[:, :8].reshape(-1, 3)]), axis=0)
    pink = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    key = pink / (min(bg[0], bg[2]) - bg[1])  # 1 : fond, 0 : objet
    hue = pink / np.maximum(a.max(axis=2), 40)  # le fond vu dans l'ombre (entre les feuilles, sous les étages)
    key = np.maximum(key, np.clip((hue - 0.45) / 0.3, 0, 1))
    lab, n = nd.label(nd.binary_opening(key < 0.4, iterations=1))
    size = nd.sum(np.ones_like(lab), lab, range(1, n + 1))
    big = [int(i) + 1 for i in np.argsort(size)[::-1][:4]]
    mid = {i: nd.center_of_mass(lab == i) for i in big}
    big.sort(key=lambda i: (mid[i][0] > im.height / 2, mid[i][1]))
    near = nd.distance_transform_edt(key < 0.8) < 5  # le bord : transparence partielle ; dedans : plein
    al = np.where(near, 1 - np.clip(key, 0, 1), 1.0)
    al = np.where(al > 0.93, 1, np.where(al < 0.12, 0, al))
    col = (a - (1 - al[..., None]) * bg) / np.maximum(al[..., None], 0.12)
    out = []
    for i, (k, *_) in zip(big, items):
        m = al * nd.binary_dilation(lab == i, iterations=2)
        # plus de reflet magenta (la boule à neige garde le mauve de son ciel)
        c = col.copy()
        spill = np.clip(np.minimum(c[..., 0], c[..., 2]) - c[..., 1] - 6, 0, None) * (np.where(near, 1, 0.4) if k == 'boule' else 1)
        c[..., 0] -= spill; c[..., 2] -= spill
        r = Image.fromarray(np.dstack([np.clip(c, 0, 255), m * 255]).astype(np.uint8), 'RGBA')
        out.append(r.crop(r.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()))
    return out

pics, lands = {}, {}
for sheet, items in SHEETS.items():
    for c, (k, mw, mh) in zip(cut(load(sheet), items), items):
        s = min(mw / c.width, mh / c.height)
        W, H = round(c.width * s, 1), round(c.height * s, 1)
        px = min(1, (6 if mh < 40 else 4 if mh < 80 else 3) * s)
        c = c.resize((round(c.width * px), round(c.height * px)), Image.LANCZOS)
        pics[k] = [webp(c, 82), W, H]
for k in LANDS:
    im = load(k); w = im.width; h = round(w * 133 / 86)  # le format de la fenêtre
    y = (im.height - h) // 2
    lands[k] = webp(im.crop((0, y, w, y + h)).resize((430, 665), Image.LANCZOS), 80)
furn = {}
for id_, sheet in FURN.items():
    furn[id_] = []
    for c in cut(load(sheet), [('',)] * 4):
        c = c.resize((round(c.width * 0.8), round(c.height * 0.8)), Image.LANCZOS)
        a = np.asarray(c).astype(np.float32); r, g, b, al = (a[..., i] for i in range(4))
        # (le velours a été peint d'un bleu plus gris que les autres)
        blue = nd.gaussian_filter(np.clip((b - r - (4 if id_ == 'sofa:velours' else 18)) / 14, 0, 1), 0.7)
        blue = np.clip(nd.grey_dilation(blue, size=3) * 1.2, 0, 1)
        lab, n = nd.label(blue > 0.3)
        size = nd.sum(np.ones_like(lab), lab, range(1, n + 1))
        blue = blue * np.isin(lab, [i + 1 for i in range(n) if size[i] > 150])
        # dessous, l'image sans l'intérieur de cette partie : rien n'est enregistré deux fois
        inside = nd.binary_erosion(blue > 0.95, iterations=2); under = a.copy(); under[inside] = 0
        one = [webp(Image.fromarray(under.astype(np.uint8), 'RGBA'), 82)]
        if (blue > 0.3).any():
            y = 0.3 * r + 0.59 * g + 0.11 * b; y = np.clip(y / np.median(y[blue > 0.8]) * 160, 0, 255)
            one.append(webp(Image.fromarray(np.dstack([y, y, y, blue * al]).astype(np.uint8), 'RGBA'), 76))
        furn[id_].append(one)
f = '// Les meubles peints par Gemini : fichier écrit par scripts/art/cut.py, ne pas modifier à la main.\n'
f += '// Par meuble, ses 4 vues : [image, la partie à colorer (couette, tissu, bois peint) seule, en gris].\n'
f += 'export const FURN = ' + json.dumps(furn, indent=1) + ';\n'
open(os.path.join(os.path.dirname(__file__), '../../src/cat/furn.js'), 'w').write(f)
print('meubles', len(f) // 1024, 'Ko')
out = '// Les images peintes par Gemini : fichier écrit par scripts/art/cut.py, ne pas modifier à la main.\n'
out += '// PIC : les petits objets, [image, largeur, hauteur], posés en (0, 0). LAND : les paysages de la fenêtre, de jour.\n'
out += 'export const PIC = ' + json.dumps(pics, indent=1) + ';\nexport const LAND = ' + json.dumps(lands, indent=1) + ';\n'
open(os.path.join(os.path.dirname(__file__), '../../src/cat/pics.js'), 'w').write(out)
for k, v in pics.items(): print(k, v[1], v[2], len(v[0]) // 1024, 'Ko')
print({k: len(v) // 1024 for k, v in lands.items()}, len(out) // 1024, 'Ko')
