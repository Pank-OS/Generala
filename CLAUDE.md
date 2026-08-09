# Anotador de Generala (Pank.OS)

PWA offline para anotar partidas de Generala. Sin build, sin dependencias: se
sirve como archivos estáticos y se publica en GitHub Pages.

Repo: https://github.com/Pank-OS/Generala

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | Cáscara: metas de PWA, `<div id="app">` y registro del service worker. Todo el DOM lo arma `app.js`. |
| `app.js` | IIFE con todo: estado, render de pantallas, tablero, modales, sonido y festejo. |
| `translations.js` | `TRANSLATIONS`, `CATEGORIES`, `CATEGORIES_SHORT`, `PLAYER_COLORS`, `COLOR_NAMES`, `FIGURE_SCORES`. |
| `style.css` | Todo el diseño. |
| `service-worker.js` | Caché offline, estrategia red-primero con la copia cacheada como respaldo. |

## Diseño

El diseño (tipografía, anchos, medidas de celda, posiciones, festejo) es una
copia del **Anotador para toda la FAMILIA**
(https://github.com/Pank-OS/Anotador-de-Generala-para-toda-la-FAMILIA), que es
un único `index.html` con todo embebido. Ante una duda de estética, esa es la
fuente de verdad: clonar de ahí en vez de inventar.

Puntos fijos que vienen de ahí y conviene no romper:

- Tipografía `'Segoe UI', Tahoma, Geneva, Verdana, sans-serif`.
- `body` de alto de ventana con `overflow:hidden`; cada `.screen` ocupa el
  ancho completo (no hay caja centrada) y hace su propio scroll.
- Tablero: celdas de 70×50, columnas `1.2fr repeat(n, 1fr)`, fila de nombres
  pegajosa de 85px arriba y columna de categorías pegajosa a la izquierda.
- Breakpoints en 768px, 480px y 1200px.

## Al tocar cualquier archivo: subir la versión

`index.html` carga los archivos con `?v=N` y `service-worker.js` cachea con
`CACHE_VERSION = 'generala-vN'`. **Los dos números se suben juntos en cada
cambio**, si no el celular sigue mostrando la copia vieja.

```
sed -i 's/?v=5/?v=6/g' index.html service-worker.js
sed -i 's/generala-v5/generala-v6/' service-worker.js
```

## Ver la app

```
python3 -m http.server 8000     # desde esta carpeta
```

Local: http://localhost:8000 · Celular en la misma red: `http://<IP-LAN>:8000`.
En el navegador conviene Ctrl+Shift+R la primera vez (service worker).

Para revisar un cambio visual sin abrir el navegador, sirve una captura
headless. Como las pantallas se navegan a botonazos, el truco es un
`_preview.html` temporal con un iframe que hace los clicks (y, si hace falta,
siembra `localStorage` con `generala_state_v2` antes de recargar):

```
google-chrome --headless=new --disable-gpu --no-sandbox \
  --force-prefers-reduced-motion --user-data-dir=/tmp/prof \
  --window-size=390,844 --virtual-time-budget=6000 \
  --screenshot=shot.png "http://localhost:8000/_preview.html"
```

`--force-prefers-reduced-motion` importa: sin eso el tiempo virtual congela las
animaciones a mitad de camino y elementos como la corona salen invisibles.
Borrar el `_preview.html` después.

## Estilo del código

- Comentarios en español y explicando **por qué**, no qué hace la línea.
- Sin frameworks ni paquetes: si algo se puede con CSS, va en CSS.
- El estado vive en `localStorage` bajo `generala_state_v2`; los puntajes se
  guardan por id de jugador (no por posición) y hay una migración del formato
  viejo (`migrateV1`) que conviene no romper.
