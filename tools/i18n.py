#!/usr/bin/env python3
"""
Versión en inglés de la web · Gutman + Lehrer
=============================================

Las páginas en castellano son la fuente. Este script arma la versión en inglés en `en/`
a partir de ellas y de los diccionarios de `i18n/*.txt`. Nunca hay que editar a mano lo que está en `en/`:
se pisa cada vez que se corre el script.

Uso (desde la raíz del repo):
    python3 tools/i18n.py            # arma en/ y avisa si falta traducir algo
    python3 tools/i18n.py --check    # solo revisa: sale con error si falta algo o si en/ quedó viejo

Cuando se cambia un texto en castellano:
  1. Se corre el script. Si un texto no está en los diccionarios, lo anota en `i18n/_faltan.txt`
     (con la página donde aparece) y en/ lo deja en castellano.
  2. Se copia el bloque a su diccionario (`i18n/<página>.txt` o `i18n/comun.txt`), se escribe la línea EN:
     y se vuelve a correr hasta que no falte nada.

Formato de los diccionarios: pares de líneas
    ES: texto en castellano (tal cual está en el HTML, con <strong>, <br>, etc.)
    EN: el mismo texto en inglés (con las mismas etiquetas)
Las líneas que empiezan con # son comentarios. El espacio en blanco se normaliza.

Qué se traduce:
  - Todo el texto visible del HTML (párrafos, títulos, botones, opciones, <title>).
  - Los atributos alt, aria-label, title, placeholder, data-cur, value (opciones y radios) y content de <meta name="description">.
  - En los <script> de cada página: los textos entre comillas simples ('…') y los textos del JSON de las fichas.

Qué más hace:
  - Direcciones en inglés: /en/projects/<slug>/, /en/services/, /en/studio/ (ver PAGINAS). Los links, las fotos y los
    scripts se reescriben solos para que apunten a la página o al archivo correcto.
  - Selector ES / EN en el header, el menú mobile y el footer de las dos versiones (también en las páginas en castellano),
    y <link rel="alternate" hreflang> en el <head>.
  - El mensaje inicial de WhatsApp va en inglés en la versión en inglés.
  - Favicon y etiquetas para compartir (Open Graph) en el <head> de cada página, con su <title>, su
    <meta name="description"> y la imagen de assets/img/og/ (ver OG_IMG).
  - sitemap.xml con todas las páginas de PAGINAS.
"""
import html, json, os, posixpath, re, sys
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOMINIO = 'https://gutmanlehrer.com/'

# Página en castellano → página en inglés (rutas desde la raíz del repo)
PAGINAS = {
    'index.html': 'en/index.html',
    'proyectos/index.html': 'en/projects/index.html',
    'servicios/index.html': 'en/services/index.html',
    'estudio/index.html': 'en/studio/index.html',
    'proyectos/duplex-en-palermo/index.html': 'en/projects/duplex-in-palermo/index.html',
    'proyectos/piso-en-bajo-belgrano/index.html': 'en/projects/apartment-in-bajo-belgrano/index.html',
    'proyectos/piso-olleros/index.html': 'en/projects/olleros-apartment/index.html',
    'proyectos/suite-villanueva/index.html': 'en/projects/villanueva-suite/index.html',
    'proyectos/piso-incas/index.html': 'en/projects/incas-apartment/index.html',
    'proyectos/piso-en-av-del-libertador/index.html': 'en/projects/apartment-on-av-del-libertador/index.html',
    'proyectos/casa-en-altamira/index.html': 'en/projects/house-in-altamira/index.html',
    'proyectos/piso-basavilbaso/index.html': 'en/projects/basavilbaso-apartment/index.html',
    'proyectos/piso-en-bajo-belgrano-2016/index.html': 'en/projects/apartment-in-bajo-belgrano-2016/index.html',
    'proyectos/loft-urbano-walmer/index.html': 'en/projects/urban-loft-walmer/index.html',
    'proyectos/living-en-casa-villanueva/index.html': 'en/projects/living-room-at-casa-villanueva/index.html',
    'proyectos/cocina-en-casa-villanueva/index.html': 'en/projects/kitchen-at-casa-villanueva/index.html',
    'privacidad/index.html': 'en/privacy/index.html',
}
# Diccionario de cada página (además de comun.txt, que vale para todas)
DICC = {
    'index.html': 'home', 'proyectos/index.html': 'proyectos', 'servicios/index.html': 'servicios', 'estudio/index.html': 'estudio',
    'privacidad/index.html': 'privacidad',
}
# Imagen para compartir (vista previa en WhatsApp, redes, etc.): assets/img/og/<nombre>.jpg, 1200 × 630.
# Las fichas usan la de su código (gl01…gl12); el resto, la indicada acá.
OG_IMG = {'index.html': 'gl06', 'proyectos/index.html': 'gl01', 'servicios/index.html': 'gl09',
          'estudio/index.html': 'gl02', 'privacidad/index.html': 'gl06'}
# Código de cada ficha (gl01…gl12): sale de la carpeta de fotos (<body data-img=".../proyectos/glXX/">),
# porque las direcciones ya no llevan el prefijo glXX-.
CODIGO = {}
for _p in PAGINAS:
    if _p.startswith('proyectos/') and _p != 'proyectos/index.html':
        _m = re.search(r'data-img="[^"]*proyectos/(gl\d\d)/"', open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), _p), encoding='utf-8').read())
        if _m: CODIGO[_p] = DICC[_p] = _m.group(1)

WA_ES = 'Hola%2C%20les%20escribo%20desde%20la%20web%20de%20Gutman%20%2B%20Lehrer.'
WA_EN = 'Hello%2C%20I%27m%20writing%20from%20the%20Gutman%20%2B%20Lehrer%20website.'

VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}
INLINE = {'a', 'abbr', 'b', 'bdi', 'cite', 'code', 'em', 'i', 'kbd', 'mark', 'q', 's', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'u'}
SKIP = {'script', 'style', 'svg', 'template', 'noscript'}
ATTRS = {'alt', 'aria-label', 'title', 'placeholder', 'data-cur'}
LINK_ATTRS = {'href', 'src', 'data-img', 'poster', 'srcset'}


def norm(s):
    return re.sub(r'\s+', ' ', s).strip()


def es_texto(s):
    """¿Es un texto para personas (y no un nombre de archivo, una clase o un valor de CSS)?"""
    s = s.strip()
    if not re.search(r'[A-Za-zÀ-ÿ]', s): return False
    if re.fullmatch(r'[0-9a-z\s/%.,()#:_-]+', s) and re.search(r'\d', s): return False  # «1 / span 7», «50% 50%»
    if re.fullmatch(r'[\w./#:-]+', s) and not re.search(r'[À-ÿ]', s): return False       # una sola palabra sin acentos
    return True


# ---------------------------------------------------------------- Árbol HTML con posiciones en el texto original
class Nodo:
    def __init__(self, tag, attrs=None, s=0, e=0, parent=None):
        self.tag, self.attrs, self.s, self.e, self.parent = tag, attrs or [], s, e, parent
        self.ins = self.ine = None   # inicio y fin del contenido
        self.out = None              # fin del elemento (incluida la etiqueta de cierre)
        self.kids = []


class Parser(HTMLParser):
    def __init__(self, src):
        super().__init__(convert_charrefs=False)
        self.src = src
        self.lines = [0]
        for m in re.finditer('\n', src): self.lines.append(m.end())
        self.root = Nodo('#root', s=0, e=0); self.root.ins = 0
        self.cur = self.root

    def off(self):
        l, c = self.getpos(); return self.lines[l - 1] + c

    def handle_starttag(self, tag, attrs):
        s = self.off(); raw = self.get_starttag_text(); e = s + len(raw)
        # cierres implícitos simples
        if tag in ('p', 'li', 'option', 'dt', 'dd') and self.cur.tag == tag: self._close(tag, s, s)
        n = Nodo(tag, attrs, s, e, self.cur); n.ins = e; n.raw = raw
        self.cur.kids.append(n)
        if tag in VOID or raw.endswith('/>'):
            n.ine = n.out = e
        else:
            self.cur = n

    def handle_startendtag(self, tag, attrs):
        s = self.off(); raw = self.get_starttag_text(); e = s + len(raw)
        n = Nodo(tag, attrs, s, e, self.cur); n.ins = n.ine = n.out = e; n.raw = raw
        self.cur.kids.append(n)

    def _close(self, tag, s, e):
        k = self.cur
        while k is not self.root and k.tag != tag: k = k.parent
        if k is self.root: return
        c = self.cur
        while True:
            c.ine = s if c is k else (c.ine if c.ine is not None else s)
            c.out = e if c is k else (c.out if c.out is not None else s)
            if c is k: break
            c = c.parent
        self.cur = k.parent

    def handle_endtag(self, tag):
        s = self.off(); m = re.compile(r'</\s*' + tag + r'\s*>', re.I).match(self.src, s)
        e = m.end() if m else s
        self._close(tag, s, e)

    def handle_data(self, d):
        s = self.off(); n = Nodo('#text', s=s, e=s + len(d), parent=self.cur); n.text = d
        self.cur.kids.append(n)

    def handle_entityref(self, name):
        self.handle_data(f'&{name};')

    def handle_charref(self, name):
        self.handle_data(f'&#{name};')

    def handle_comment(self, d):
        s = self.off(); n = Nodo('#comment', s=s, e=s + len(d) + 7, parent=self.cur)
        self.cur.kids.append(n)


def parsear(src):
    p = Parser(src); p.feed(src); p.close()
    # Los textos seguidos (texto + entidades) se unen en uno solo
    def unir(n):
        out = []
        for k in n.kids:
            if k.tag == '#text' and out and out[-1].tag == '#text' and out[-1].e == k.s:
                out[-1].e = k.e; out[-1].text += k.text
            else:
                out.append(k)
        n.kids = out
        for k in n.kids:
            if k.tag not in ('#text', '#comment'): unir(k)
    unir(p.root)
    return p.root


def tiene_bloque(n):
    """Un elemento «en línea» que adentro tiene bloques se trata como bloque."""
    for k in n.kids:
        if k.tag in ('#text', '#comment'): continue
        if k.tag not in INLINE or tiene_bloque(k): return True
    return False


# ---------------------------------------------------------------- Unidades de traducción
def unidades(root, src):
    """Devuelve [(inicio, fin, html)] de cada texto a traducir y [(nodo)] de los elementos con atributos."""
    units, elems = [], []

    def visitar(n):
        if n.tag != '#root': elems.append(n)
        if n.tag in SKIP or n.tag in VOID: return
        run = []

        def cerrar():
            if not run: return
            directo = any(k.tag == '#text' and k.text.strip() for k in run)
            if directo:
                a = next(k for k in run if not (k.tag == '#text' and not k.text.strip()))
                b = next(k for k in reversed(run) if not (k.tag == '#text' and not k.text.strip()))
                fin = b.e if b.tag == '#text' else b.out
                txt = src[a.s:fin]
                # sin espacios en los bordes
                ls = len(txt) - len(txt.lstrip()); rs = len(txt) - len(txt.rstrip())
                if txt.strip(): units.append((a.s + ls, fin - rs, txt.strip()))
                for k in run:   # los atributos de los elementos de adentro también se traducen
                    if k.tag not in ('#text', '#comment'): recolectar(k)
            else:
                for k in run:
                    if k.tag not in ('#text', '#comment'): visitar(k)
            run.clear()

        for k in n.kids:
            if k.tag == '#comment':
                cerrar(); continue
            if k.tag == '#text':
                run.append(k); continue
            if 'lang' in (dict(k.attrs).get('class') or '').split():   # el selector de idioma lo pone poner_selector()
                cerrar(); continue
            if k.tag in INLINE and not tiene_bloque(k):
                run.append(k); continue
            cerrar(); visitar(k)
        cerrar()

    def recolectar(n):
        elems.append(n)
        for k in n.kids:
            if k.tag not in ('#text', '#comment'): recolectar(k)

    visitar(root)
    return units, elems


# ---------------------------------------------------------------- Diccionarios
def leer_dicc(path):
    d, es, ln_es = {}, None, 0
    if not os.path.exists(path): return d
    with open(path, encoding='utf-8') as f:
        for i, line in enumerate(f, 1):
            line = line.rstrip('\n')
            if not line.strip() or line.lstrip().startswith('#'): continue
            if line.startswith('ES:'):
                if es is not None: raise SystemExit(f'{path}:{ln_es}: «ES:» sin su «EN:»')
                es, ln_es = norm(line[3:]), i
            elif line.startswith('EN:'):
                if es is None: raise SystemExit(f'{path}:{i}: «EN:» sin su «ES:»')
                en = norm(line[3:])
                if es in d and d[es] != en: raise SystemExit(f'{path}:{i}: «{es}» tiene dos traducciones distintas')
                d[es] = en; es = None
            else:
                raise SystemExit(f'{path}:{i}: cada línea tiene que empezar con ES:, EN: o #')
    if es is not None: raise SystemExit(f'{path}:{ln_es}: «ES:» sin su «EN:»')
    return d


# ---------------------------------------------------------------- Rutas
def es_pagina(path):
    return path in PAGINAS


def resolver(base_dir, u):
    """Ruta (desde la raíz) a la que apunta el link relativo u, o None si no es relativo."""
    if not u or re.match(r'^[a-z][a-z0-9+.-]*:', u, re.I) or u.startswith(('#', '//', '/', '$', '{')): return None
    m = re.match(r'^([^?#]*)(.*)$', u); p, rest = m.group(1), m.group(2)
    if not p: return None
    t = posixpath.normpath(posixpath.join(base_dir, p))
    if t == '.': t = ''
    return t, p.endswith('/') or p in ('.', './', '..', '../'), rest


def destino(t, carpeta):
    """Para una ruta del sitio en castellano, la ruta equivalente en inglés (o la misma si es un archivo compartido)."""
    pag = (t + '/index.html').lstrip('/') if carpeta else t
    if pag in PAGINAS:
        en = PAGINAS[pag]
        return (posixpath.dirname(en), True) if carpeta else (en, False)
    return t, carpeta


def relativo(target, carpeta, desde_dir):
    r = posixpath.relpath(target or '.', desde_dir or '.')
    if carpeta: r = './' if r == '.' else r + '/'
    return r


def reescribir_url(u, es_dir, en_dir, solo_paginas=False):
    r = resolver(es_dir, u)
    if r is None: return u
    t, carpeta, rest = r
    pag = (t + '/index.html').lstrip('/') if carpeta else t
    existe = os.path.exists(os.path.join(ROOT, t)) if t else True
    if solo_paginas and pag not in PAGINAS: return u
    if not existe and pag not in PAGINAS: return u
    nt, nc = destino(t, carpeta)
    return relativo(nt, nc, en_dir) + rest


# ---------------------------------------------------------------- Selector de idioma
def selector(es_page, actual):
    """HTML del selector ES / EN para la página es_page vista en el idioma `actual`."""
    en_page = PAGINAS[es_page]
    aqui = es_page if actual == 'es' else en_page
    d = posixpath.dirname(aqui)
    href_es = relativo(posixpath.dirname(es_page), True, d)
    href_en = relativo(posixpath.dirname(en_page), True, d)
    cur = lambda l: ' aria-current="true"' if l == actual else ''
    return (f'<a href="{href_es}" hreflang="es" lang="es" data-lang="es"{cur("es")}>ES</a><i aria-hidden="true">/</i>'
            f'<a href="{href_en}" hreflang="en" lang="en" data-lang="en"{cur("en")}>EN</a>')


def alternates(es_page):
    url = lambda p: DOMINIO + posixpath.dirname(p) + ('/' if posixpath.dirname(p) else '')
    en_page = PAGINAS[es_page]
    return ('<!-- i18n:alt -->'
            f'<link rel="alternate" hreflang="es" href="{url(es_page)}">'
            f'<link rel="alternate" hreflang="en" href="{url(en_page)}">'
            f'<link rel="alternate" hreflang="x-default" href="{url(es_page)}">'
            '<!-- /i18n:alt -->')


def url_pagina(p):
    return DOMINIO + posixpath.dirname(p) + ('/' if posixpath.dirname(p) else '')


def meta_social(src, es_page, actual):
    """Favicon y etiquetas Open Graph / Twitter, armadas con el <title> y la <meta name="description"> de la página."""
    aqui = es_page if actual == 'es' else PAGINAS[es_page]
    d = posixpath.dirname(aqui)
    up = '../' * (len(d.split('/')) if d else 0)
    m = re.search(r'<title>(.*?)</title>', src, re.S)
    titulo = m.group(1).strip() if m else 'Gutman + Lehrer'
    m = re.search(r'<meta name="description" content="([^"]*)"', src)
    desc = m.group(1) if m else ''
    img = DOMINIO + 'assets/img/og/' + (CODIGO.get(es_page) or OG_IMG.get(es_page, 'gl06')) + '.jpg'
    loc, alt = ('es_AR', 'en_GB') if actual == 'es' else ('en_GB', 'es_AR')
    return ('<!-- i18n:meta -->'
            f'<link rel="icon" href="{up}favicon.ico" sizes="any"><link rel="icon" href="{up}favicon.svg" type="image/svg+xml">'
            f'<link rel="apple-touch-icon" href="{up}apple-touch-icon.png">'
            '<meta property="og:type" content="website"><meta property="og:site_name" content="Gutman + Lehrer">'
            f'<meta property="og:title" content="{titulo}"><meta property="og:description" content="{desc}">'
            f'<meta property="og:url" content="{url_pagina(aqui)}"><meta property="og:image" content="{img}">'
            '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'
            f'<meta property="og:locale" content="{loc}"><meta property="og:locale:alternate" content="{alt}">'
            '<meta name="twitter:card" content="summary_large_image">'
            '<!-- /i18n:meta -->')


def poner_selector(src, es_page, actual):
    lab = 'Idioma' if actual == 'es' else 'Language'
    sel = selector(es_page, actual)
    # header (y cualquier .lang que ya tenga el selector)
    src = re.sub(r'<span class="lang"[^>]*>.*?</span>(?=<a class="u")',
                 f'<span class="lang" role="group" aria-label="{lab}">{sel}</span>', src, flags=re.S)
    # footer: «ES / EN · <a>Privacidad</a>»
    src = re.sub(r'<div class="legal">(<span>[^<]*</span>)<span>(?:ES / EN|<span class="lang"[^>]*>.*?</span>) · ',
                 lambda m: f'<div class="legal">{m.group(1)}<span><span class="lang" role="group" aria-label="{lab}">{sel}</span> · ',
                 src, flags=re.S)
    # <head>
    src = re.sub(r'<!-- i18n:alt -->.*?<!-- /i18n:alt -->\n?', '', src, flags=re.S)
    src = re.sub(r'<!-- i18n:meta -->.*?<!-- /i18n:meta -->\n?', '', src, flags=re.S)
    src = src.replace('</title>\n', '</title>\n' + alternates(es_page) + '\n' + meta_social(src, es_page, actual) + '\n', 1)
    return src


def sitemap():
    """sitemap.xml con las páginas en los dos idiomas y sus alternativas (hreflang)."""
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for es_page, en_page in PAGINAS.items():
        alts = (f'<xhtml:link rel="alternate" hreflang="es" href="{url_pagina(es_page)}"/>'
                f'<xhtml:link rel="alternate" hreflang="en" href="{url_pagina(en_page)}"/>'
                f'<xhtml:link rel="alternate" hreflang="x-default" href="{url_pagina(es_page)}"/>')
        for p in (es_page, en_page):
            out.append(f'  <url><loc>{url_pagina(p)}</loc>{alts}</url>')
    out.append('</urlset>')
    return '\n'.join(out) + '\n'


# ---------------------------------------------------------------- Traducción de una página
class Faltan:
    def __init__(self): self.items = {}

    def add(self, page, txt, donde=''):
        self.items.setdefault(page, {})
        self.items[page].setdefault(txt, donde)


def traducir_texto(txt, d, faltan, page, donde=''):
    k = norm(txt)
    if k in d: return d[k], True
    if not re.search(r'[A-Za-zÀ-ÿ]{2}', html.unescape(re.sub(r'<[^>]+>', ' ', k))): return txt, False
    faltan.add(page, k, donde); return txt, False


def traducir_js(code, d, faltan, page, es_dir, en_dir, slugs):
    """Textos entre comillas simples dentro de un <script>."""
    def rep(m):
        raw = m.group(1)
        val = raw.replace("\\'", "'")
        if val in slugs: return "'" + slugs[val] + "'"
        if '/' in val and not re.search(r'\s', val):
            nu = reescribir_url(val, es_dir, en_dir)
            if nu != val: return "'" + nu + "'"
        k = norm(val)
        if k in d: return "'" + d[k].replace("'", "\\'") + "'"
        t = re.sub(r'<[^>]+>', '', val).strip()
        if re.match(r'^\(?[a-z-]+\s*:', t): t = ''   # media queries y similares
        if t and (es_texto(t) and (' ' in t or re.search(r'[À-ÿ]', t)) or re.fullmatch(r'[A-ZÁÉÍÓÚÑ][a-záéíóúñü]+', t)):
            faltan.add(page, k, 'script')
        return m.group(0)
    return re.sub(r"'((?:[^'\\\n]|\\.)*)'", rep, code)


def traducir_json(code, d, faltan, page):
    data = json.loads(code)
    def walk(x):
        if isinstance(x, str):
            if not es_texto(x): return x
            k = norm(x)
            if k in d: return d[k]
            faltan.add(page, k, 'ficha-data'); return x
        if isinstance(x, list): return [walk(i) for i in x]
        if isinstance(x, dict): return {kk: walk(v) for kk, v in x.items()}
        return x
    return json.dumps(walk(data), ensure_ascii=False)


def traducir_pagina(es_page, d, faltan):
    src = open(os.path.join(ROOT, es_page), encoding='utf-8').read()
    en_page = PAGINAS[es_page]
    es_dir, en_dir = posixpath.dirname(es_page), posixpath.dirname(en_page)
    slugs = {posixpath.basename(posixpath.dirname(k)): posixpath.basename(posixpath.dirname(v))
             for k, v in PAGINAS.items() if k.startswith('proyectos/gl')}
    root = parsear(src)
    units, elems = unidades(root, src)
    reps = []  # (inicio, fin, nuevo)

    for s, e, txt in units:
        nu, ok = traducir_texto(txt, d, faltan, es_page)
        if ok: reps.append((s, e, nu))

    for n in elems:
        if not getattr(n, 'raw', None): continue
        raw = n.raw; nuevo = raw
        for name, val in n.attrs:
            if val is None: continue
            traducible = name in ATTRS or (name == 'value' and n.tag in ('option', 'input') and dict(n.attrs).get('type') != 'hidden') \
                or (name == 'content' and n.tag == 'meta' and dict(n.attrs).get('name') in ('description', 'og:description', 'og:title'))
            if traducible and val.strip():
                k = norm(val)
                if k in d:
                    nuevo = re.sub(r'(\s' + re.escape(name) + r'=")' + re.escape(html.escape(val, quote=True).replace('&#x27;', "'")) + '"',
                                   lambda m: m.group(1) + html.escape(d[k], quote=True).replace('&#x27;', "'") + '"', nuevo, count=1)
                    if nuevo == raw and val:  # el valor estaba escrito de otra forma (comillas simples, entidades)
                        nuevo = nuevo.replace(f'{name}="{val}"', f'{name}="{html.escape(d[k], quote=True)}"', 1)
                elif es_texto(val) or name in ATTRS and re.search(r'[A-Za-zÀ-ÿ]{2}', val):
                    faltan.add(es_page, k, f'atributo {name}')
            if name in LINK_ATTRS:
                if name == 'srcset':
                    nv = ', '.join(' '.join([reescribir_url(p.split()[0], es_dir, en_dir)] + p.split()[1:]) for p in val.split(','))
                else:
                    nv = reescribir_url(val, es_dir, en_dir)
                if WA_ES in nv: nv = nv.replace(WA_ES, WA_EN)
                if nv != val:
                    nuevo = re.sub(r'(\s' + re.escape(name) + r'=")' + re.escape(val) + '"', lambda m: m.group(1) + nv + '"', nuevo, count=1)
        if nuevo != raw: reps.append((n.s, n.s + len(raw), nuevo))

    # <script>: JSON de las fichas y textos del JS
    for n in elems:
        if n.tag != 'script' or n.ins is None or n.ine is None or n.ine <= n.ins: continue
        code = src[n.ins:n.ine]
        if dict(n.attrs).get('type') == 'application/json':
            nu = traducir_json(code, d, faltan, es_page)
        else:
            nu = traducir_js(code, d, faltan, es_page, es_dir, en_dir, slugs)
        if nu != code: reps.append((n.ins, n.ine, nu))

    # aplicar de atrás para adelante (sin superposiciones)
    reps.sort(key=lambda r: (r[0], -r[1]))
    out, pos, last_end = [], 0, -1
    for s, e, nu in reps:
        if s < last_end: continue
        out.append(src[pos:s]); out.append(nu); pos = e; last_end = e
    out.append(src[pos:])
    res = ''.join(out)
    res = res.replace('<html lang="es">', '<html lang="en">', 1)
    res = res.replace(WA_ES, WA_EN)
    res = poner_selector(res, es_page, 'en')
    aviso = '<!-- Versión en inglés generada por tools/i18n.py a partir de ' + es_page + '. No editar a mano: los cambios se hacen en castellano y en i18n/. -->\n'
    res = res.replace('<!DOCTYPE html>\n', '<!DOCTYPE html>\n' + aviso, 1)
    return res


# ---------------------------------------------------------------- Principal
def main():
    check = '--check' in sys.argv
    dirs = os.path.join(ROOT, 'i18n')
    comun = leer_dicc(os.path.join(dirs, 'comun.txt'))
    todos_usados = set()
    faltan = Faltan()
    cambios = []
    for es_page in PAGINAS:
        d = dict(comun)
        propio = leer_dicc(os.path.join(dirs, DICC[es_page] + '.txt'))
        d.update(propio)
        # selector en la página en castellano
        es_path = os.path.join(ROOT, es_page)
        src = open(es_path, encoding='utf-8').read()
        nsrc = poner_selector(src, es_page, 'es')
        if nsrc != src:
            cambios.append(es_page)
            if not check: open(es_path, 'w', encoding='utf-8').write(nsrc)
        out = traducir_pagina(es_page, d, faltan)
        en_path = os.path.join(ROOT, PAGINAS[es_page])
        viejo = open(en_path, encoding='utf-8').read() if os.path.exists(en_path) else None
        if viejo != out:
            cambios.append(PAGINAS[es_page])
            if not check:
                os.makedirs(os.path.dirname(en_path), exist_ok=True)
                open(en_path, 'w', encoding='utf-8').write(out)

    sm_path, sm = os.path.join(ROOT, 'sitemap.xml'), sitemap()
    if (open(sm_path, encoding='utf-8').read() if os.path.exists(sm_path) else None) != sm:
        cambios.append('sitemap.xml')
        if not check: open(sm_path, 'w', encoding='utf-8').write(sm)

    fpath = os.path.join(dirs, '_faltan.txt')
    n = sum(len(v) for v in faltan.items.values())
    if n:
        lines = ['# Textos sin traducir. Copiar cada bloque a su diccionario, completar EN: y volver a correr tools/i18n.py', '']
        for page, items in faltan.items.items():
            lines.append(f'# ---- {page} → i18n/{DICC[page]}.txt (o comun.txt si se repite en otras páginas)')
            for t, donde in items.items():
                if donde: lines.append(f'# ({donde})')
                lines += [f'ES: {t}', 'EN: ', '']
        if not check: open(fpath, 'w', encoding='utf-8').write('\n'.join(lines))
        print(f'Faltan {n} textos por traducir (ver i18n/_faltan.txt). Esas partes quedan en castellano en en/.')
    elif os.path.exists(fpath) and not check:
        os.remove(fpath)
    if check:
        if cambios: print('Desactualizado: ' + ', '.join(cambios))
        sys.exit(1 if (n or cambios) else 0)
    print(f'Listo: {len(PAGINAS)} páginas en inglés en en/.' + (f' Actualizadas: {len(cambios)}.' if cambios else ' Sin cambios.'))


if __name__ == '__main__':
    main()
