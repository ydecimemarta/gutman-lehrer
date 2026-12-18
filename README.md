# Gutman Lehrer Arquitectas — web

Sitio estático (HTML/CSS/JS) publicado con GitHub Pages.

- `index.html` — home
- `proyectos/<slug>/index.html` — fichas de proyecto (una carpeta por obra)
- `assets/css`, `assets/js`, `assets/img` — estilos, scripts e imágenes
  - `assets/css/ficha.css` y `assets/js/ficha.js` — estilos y lógica compartidos por todas las fichas
  - `assets/img/proyectos/glXX/` — fotos de cada obra en WebP (`GL03-01.webp`, etc.)
  - Cada ficha lleva sus datos propios (carrusel «Luz y materia», pares de antes / después) en `<script type="application/json" id="ficha-data">` y la carpeta de fotos en `<body data-img>`.
- Contenido: docs del proyecto (Documento maestro, decisiones de contenido, textos v1)
- Fotos: Google Drive › Gutman+Lehrer

Dominio propio: se agrega un archivo `CNAME` cuando esté listo.

## Fichas publicadas

| Código | Ficha |
|---|---|
| GL01 | `proyectos/duplex-en-palermo/` |
| GL02 | `proyectos/piso-en-bajo-belgrano/` |
| GL03 | `proyectos/piso-olleros/` |
| GL05 | `proyectos/piso-incas/` |
| GL06 | `proyectos/piso-en-av-del-libertador/` |
| GL07 | `proyectos/casa-en-altamira/` |
| GL08 | `proyectos/piso-basavilbaso/` |
| GL09 | `proyectos/piso-en-bajo-belgrano-2016/` |
| GL11 | `proyectos/living-en-casa-villanueva/` |
| GL12 | `proyectos/cocina-en-casa-villanueva/` |
| GL10 | `proyectos/gl10-loft-urbano-walmer/` |

El panel de pruebas abajo a la izquierda (tipografía de títulos y color del footer) es temporal, para elegir con el estudio.

## Versión en inglés (`en/`)

La web abre en castellano. La versión en inglés está en `en/` (`/en/`, `/en/projects/<slug>/`, `/en/services/`, `/en/studio/`)
y **se genera** a partir de las páginas en castellano con `tools/i18n.py`. **No se edita a mano nada de `en/`**: se pisa.

Cada vez que se cambia algo en castellano (texto, fotos, estructura, estilos):

```
python3 tools/i18n.py          # rearma en/ y lista en i18n/_faltan.txt lo que falte traducir
python3 tools/i18n.py --check  # sale con error si falta traducir algo o si en/ quedó viejo
```

- Las traducciones están en `i18n/*.txt`, en pares `ES:` / `EN:` (`comun.txt` para lo que se repite; uno por página).
  Si aparece un texto nuevo, va a `i18n/_faltan.txt`: se copia a su diccionario, se completa `EN:` y se vuelve a correr.
- El script también pone el selector ES / EN (header, menú mobile y footer) en las dos versiones, los `hreflang` del `<head>`,
  traduce los textos de los `<script>` y del JSON de las fichas, y reescribe links y fotos para que apunten bien desde `en/`.
- Página nueva: sumarla a `PAGINAS` en `tools/i18n.py` (con su dirección en inglés) y crear su diccionario.
- Inglés británico, con el glosario que está al principio de `i18n/comun.txt`.
