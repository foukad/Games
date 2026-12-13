#!/usr/bin/env python3
"""Fabrique la version hors ligne d'Étoile de foot (F2A, le jeu).
Usage : python3 build_hors_ligne.py [index.html] [sortie.html]
Intègre three.js r128 (MIT) et les polices Barlow / Saira Condensed (SIL OFL 1.1)
dans un seul fichier HTML qui s'ouvre d'un double-clic, sans internet."""
import base64, os, re, sys
H = os.path.dirname(os.path.abspath(__file__))
src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, '..', 'index.html')
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(H, '..', 'hors-ligne', 'F2A-Etoile-de-foot.html')
s = open(src, encoding='utf8').read()
three = open(os.path.join(H, 'three-r128.min.js'), encoding='utf8').read()
tag = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'
assert s.count(tag) == 1, 'balise three.js introuvable'
s = s.replace(tag, '<script>' + three.replace('</script', '<\\/script') + '</script>')
faces = []
for fam, fn, w in [('Barlow', 'barlow-latin-400', 400), ('Barlow', 'barlow-latin-600', 600), ('Barlow', 'barlow-latin-800', 800),
                   ('Saira Condensed', 'saira-condensed-latin-600', 600), ('Saira Condensed', 'saira-condensed-latin-800', 800)]:
    b = base64.b64encode(open(os.path.join(H, 'polices', fn + '-normal.woff2'), 'rb').read()).decode()
    faces.append("@font-face{font-family:'%s';font-style:normal;font-weight:%d;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2')}" % (fam, w, b))
s = re.sub(r'<link rel="preconnect"[^>]*>\s*', '', s)
s, n = re.subn(r'<link href="https://fonts.googleapis.com[^>]*>', '<style>' + ''.join(faces) + '</style>', s)
assert n == 1, 'balise polices introuvable'
assert 'https://cdnjs' not in s and 'fonts.googleapis' not in s
os.makedirs(os.path.dirname(out), exist_ok=True)
open(out, 'w', encoding='utf8').write(s)
print(out, round(len(s.encode()) / 1e6, 1), 'Mo')
