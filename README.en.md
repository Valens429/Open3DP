![Open3DP: draw in 2D and add 3D objects](docs/portada.png)

# Open3DP (O3DP)

[Español](README.md) · **English**

A 2D and 3D drawing editor for Windows, laid out like Paint 3D, the program Microsoft discontinued. It is an independent project, not affiliated with Microsoft.

## What it does

- **Brushes:** marker, calligraphy pen, oil, watercolor, pixel, pencil, eraser, crayon, spray can and fill.
- **2D shapes and text**, also text in 3D, with the fonts installed on your computer.
- **Drag and drop:** images land where you drop them, and pasted content appears under the cursor.
- **3D shapes:** solids, figures, models and doodles, created by dragging on the canvas.
- **3D view** with a perspective camera.
- **Select, crop and magic select** to separate an object from its background.
- Lighting effects and canvas resizing, with undo and redo.
- Opens and saves PNG, JPG, WebP and its own `.o3dp` projects.
- **English and Spanish:** follows the Windows language; change it in Menu → Settings → Language.

A welcome screen (New, Open, Paste) appears at startup and can be turned off.

## Screenshots

The screenshots show the Spanish interface.

| Brushes | 3D shapes |
| --- | --- |
| ![Strokes from each brush](docs/pinceles.png) | ![3D objects over a drawing](docs/formas3d.png) |
| **3D view** | **Magic select** |
| ![The same scene in perspective](docs/vista3d.png) | ![A house cut out automatically](docs/seleccion-magica.png) |

## Run

You need [Node.js](https://nodejs.org/).

    npm install
    npm start

## Build the executable

    npm run dist

`dist/` gets the installer (`Open3DP-Instalar-x.y.z.exe`) and a portable version. They are not signed, so Windows may show a warning when you open them.

## Use it as the default app

Only the installer registers the file types. After installing: right click an image → **Open with** → **Choose another app** → Open3DP → **Always**. Repeat for each type (`.png`, `.jpg`, `.webp`).

`Ctrl+S` overwrites the open image in its own format.

## Mouse and selection

- Wheel: zoom toward the pointer.
- Right or middle button, or Space + drag: pan the view. Over a 3D object, the right button rotates it.
- Select: drag to mark a rectangle; the selection can be moved, stretched and rotated (Shift snaps to 15°). `Ctrl+A` selects everything.

## Magic select

1. Fit the box around the object and press **Next**.
2. Fix the cutout with **Add** or **Remove**.
3. **Done** turns it into a selection; *Autofill background* covers the hole.

## 3D objects and 3D view

- Pick a shape and drag on the canvas to create it (Shift keeps proportions).
- Round handles: top rotates in the plane, right tilts, bottom turns sideways, left changes depth.
- 3D view: right button (or drag the background) orbits, wheel zooms, middle button pans. Objects can be moved and edited there.

## Structure

Electron, with plain HTML, CSS and JavaScript.

- `main.js`, `preload.js`: Electron window, saving and clipboard.
- `src/index.html`, `src/estilo.css`: interface layout.
- `src/idioma.js`: English and Spanish text.
- `src/app.js`: document, history, view and files.
- `src/pinceles.js`: stroke engine for each brush.
- `src/objetos3d.js`: 3D object handles and 3D view.
- `src/magica.js`, `src/segmentar.js`: magic select and automatic cutout.
- `src/herramientas.js`: shapes, text, selection, crop and pointer.
- `src/bienvenida.js`: start screen and opening with a file.
- `src/paneles.js`: toolbars, side panel, menu and shortcuts.
- `src/render3d.js`: solids, models, doodles and 3D text (WebGL).
- `src/iconos.js`: icons and shape outlines.

## Current limitations

- Objects can be edited in the 3D view, but you cannot paint there.
- 3D objects sit above the paint and cannot be painted on.
- Curves have a fixed shape; their points cannot be edited.
- Magic select relies on color: with a background similar to the object you have to fix it by hand.
- No digital signature.
- Overwriting a photo drops its metadata (EXIF) and, for an animated WebP, the animation.
