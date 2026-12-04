# Wikibox Elections Emulator

[English](README.md) · [Português (BR)](README.pt-BR.md) · **Español** · [Français](README.fr.md) · [Русский](README.ru.md)

Editor visual de **fichas electorales al estilo Wikipedia** (Vector 2022, Vector clásico, MonoBook y modo oscuro), 100 % en el navegador: HTML + CSS + JavaScript puro, sin backend, sin dependencias externas y sin compilación. Funciona sin conexión y se puede publicar directamente en **GitHub Pages**.

Powered by Pantheon Team

## Funciones

- **Plantillas:** primera vuelta (candidatos ilimitados), segunda vuelta, proyección de votos / encuesta, **primarias**, **parlamentarias** (tabla de partidos por cámara), **referéndum** y desde cero.
- **3 formatos de ficha** (General → Formato de la ficha), elegidos automáticamente según el tipo de elección:
  - *Candidatos* — `{{Infobox election}}` (presidenciales y primarias: delegados, contiendas ganadas, líneas centradas como "N delegados en juego / M necesarios").
  - *Tabla de partidos* — `{{Infobox legislative election}}`: una o varias cámaras, cada una con escaños en disputa, mayoría (automática), participación y una tabla Partido | Líder | Votos | % | Escaños | +/– (el +/– se calcula a partir de los escaños anteriores).
  - *Referéndum* — `{{Infobox referendum}}`: pregunta, opciones (Sí/No o más), iconos ✔/✘, filas de válidos/nulos/total/participación y barra de resultados con marcador del 50 % (u otro umbral).
- **Vista previa en vivo** fiel al aspecto de Wikipedia, con tabla de resultados al estilo `{{Election box}}` y marco de artículo opcional.
- **Control total de los campos:** nombre, fechas (una o dos vueltas), país, bandera, tipo, elección anterior/siguiente, electores, participación, votos en blanco y nulos, abstención, mayoría, variación, escaños, votos electorales, compañero de fórmula, coalición, cargo anterior, campos y filas personalizados, "antes/después de la elección", mapas y varias imágenes.
- **Cálculos automáticos** (porcentajes, totales, participación, abstención, mayoría) que se pueden sustituir a mano.
- **Apariencia:** colores, fuente, tamaños, alineación, ancho, candidatos por fila, forma/proporción/borde de las fotos, barra de color del partido.
- **Exportación:** PNG (1×–4×, fondo transparente o blanco), SVG, HTML con CSS incrustado, wikitexto y JSON.
- **Biblioteca** de colores de partidos (Brasil, EE. UU., Reino Unido, Francia, España, Portugal, Alemania, Rusia, Argentina, México + paleta neutra), banderas incluidas y partidos/banderas propios (importar/exportar biblioteca).
- **Deshacer/Rehacer**, nuevo, abrir/guardar, guardado automático en el navegador, arrastrar y soltar un `.json` para abrirlo.
- **5 idiomas completos:** Português (BR), English, Español, Français, Русский — interfaz y etiquetas de la ficha. El idioma de la ficha puede ser distinto del de la interfaz.

## Estructura

```
/
├── index.html          ← raíz: detecta el idioma del navegador (o ?lang=xx)
├── pt/index.html       ← versión en portugués
├── en/index.html       ← versión en inglés
├── es/index.html       ← versión en español
├── fr/index.html       ← versión en francés
├── ru/index.html       ← versión en ruso
├── css/app.css         ← estilos de la interfaz del editor
├── js/
│   ├── i18n.js         ← todas las traducciones (interfaz + etiquetas de la ficha)
│   ├── render.js       ← genera el HTML/CSS de las fichas (vista previa y exportaciones)
│   ├── state.js        ← modelo de datos, deshacer/rehacer, guardado automático
│   ├── templates.js    ← las plantillas incluidas
│   ├── library.js      ← colores de partidos y banderas
│   ├── editor.js       ← panel de edición
│   ├── export.js       ← PNG, SVG, HTML, wikitexto, JSON
│   └── app.js          ← diseño, barra de herramientas, ventanas, atajos
├── README*.md          ← este archivo en 5 idiomas
└── .nojekyll           ← hace que GitHub Pages sirva los archivos tal cual
```

Las páginas de idioma tienen pocas líneas: definen `window.WBE_LANG` y cargan los mismos archivos de `css/` y `js/`. No hay código duplicado: una corrección en `js/` vale para todos los idiomas.

## Publicar en GitHub Pages

1. Cree un repositorio en GitHub (por ejemplo `wikibox-elections-emulator`).
2. Suba **el contenido** de esta carpeta a la raíz del repositorio (`index.html` debe quedar en la raíz):
   ```bash
   cd wikibox-elections-emulator
   git init
   git add .
   git commit -m "Wikibox Elections Emulator"
   git branch -M main
   git remote add origin https://github.com/SU-USUARIO/wikibox-elections-emulator.git
   git push -u origin main
   ```
   O, desde la web: **Add file → Upload files** y arrastre todos los archivos y carpetas.
3. En el repositorio: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, elija `main` y la carpeta `/ (root)`, y haga clic en **Save**.
4. En uno o dos minutos el sitio estará en:
   - `https://SU-USUARIO.github.io/wikibox-elections-emulator/` (detección automática del idioma)
   - `https://SU-USUARIO.github.io/wikibox-elections-emulator/pt/`
   - `https://SU-USUARIO.github.io/wikibox-elections-emulator/en/`
   - `https://SU-USUARIO.github.io/wikibox-elections-emulator/es/`
   - `https://SU-USUARIO.github.io/wikibox-elections-emulator/fr/`
   - `https://SU-USUARIO.github.io/wikibox-elections-emulator/ru/`

Dominio propio: en **Settings → Pages → Custom domain**. También funcionan subdominios por idioma (p. ej. `es.sudominio.com`): publique cada carpeta como un sitio aparte, copie `css/` y `js/` con ella y, en la página, cambie `window.WBE_BASE` a `'./'` y las rutas `../` por `./`.

## Uso sin conexión / local

Basta con abrir `index.html` (o `es/index.html`, etc.) en el navegador; no hace falta servidor. Los scripts son clásicos (no módulos ES) precisamente para que funcionen con `file://`.

## Idiomas

- El selector está en la esquina superior derecha; cada botón abre la carpeta de ese idioma.
- La página raíz elige el idioma en este orden: `?lang=xx` → último idioma usado → idioma del navegador → portugués.
- El proyecto en edición se conserva al cambiar de idioma (guardado automático local).
- En **General → Idioma de la ficha** puede generar la ficha/wikitexto en un idioma distinto al de la interfaz.

**Añadir un idioma:** copie el bloque `D.en` de `js/i18n.js` (y su complemento `Object.assign(D.en, …)` más abajo), tradúzcalo, añada el código a `WBE.LANGS`, `WBE.LANG_NAMES`, `WBE.LANG_HTML` y a `WBE.LOCALES` (`js/render.js`), y cree la carpeta `xx/index.html` copiando una existente con `window.WBE_LANG = 'xx'`.

## Notas sobre la exportación

- **PNG/SVG** se generan con `<foreignObject>` (sin bibliotecas). Las imágenes externas solo se incluyen si su servidor permite CORS; para asegurarse, use **Subir** (la imagen pasa a formar parte del proyecto). Safari puede bloquear el PNG; en ese caso use Chrome/Firefox/Edge o exporte en SVG.
- El **wikitexto** usa los nombres de parámetros de la Wikipedia en inglés (`nominee1`, `colour1`, `popular_vote1`, `1blank`/`1data1`, `delegate_count1`, `party1`/`leader1`/`seats1`/`last_election1`, `yes`/`no`/`electorate` …). Las elecciones con candidatos exportan `{{Infobox election}}` + `{{Election box …}}`; las parlamentarias, `{{Infobox legislative election}}` + una wikitable de resultados por cámara; los referéndums, `{{Infobox referendum}}` + `{{Referendum}}`. Otras Wikipedias usan plantillas propias (Ficha de elección, Info/Eleição, Infobox Élection…), así que puede ser necesario adaptar los nombres; las etiquetas y los números ya salen en el idioma de la ficha. Las imágenes deben estar en Wikimedia Commons: rellene el campo "Nombre del archivo en Commons (wikitexto)" de cada imagen. La ficha de Wikipedia admite como máximo 9 candidatos; la tabla `{{Election box}}` los incluye a todos.
- Los colores de partidos incluidos son aproximaciones y se pueden ajustar.

## Atajos de teclado

`Ctrl+Z` deshacer · `Ctrl+Y` / `Ctrl+Shift+Z` rehacer · `Ctrl+S` guardar JSON · `Ctrl+O` abrir · `Ctrl+E` exportar · `Esc` cierra ventanas · `Ctrl + rueda del ratón` zoom en la vista previa.

## Formato en los campos de texto

`'''negrita'''` · `''cursiva''` · `[[Artículo|texto]]` (color de enlace) · `<br>` o Intro para un salto de línea.

---

Powered by Pantheon Team
