![Open3DP: dibujá en 2D y sumá objetos 3D](docs/portada.png)

# Open3DP (O3DP)

**Español** · [English](README.en.md)

Editor de dibujo 2D y 3D para Windows, con una organización inspirada en Paint 3D, el programa que Microsoft dejó de ofrecer. Es un proyecto independiente, sin relación con Microsoft.

## Qué hace

- **Pinceles:** marcador, pluma, óleo, acuarela, píxel, lápiz, borrador, crayón, aerosol y relleno.
- **Formas 2D y texto**, también en 3D, con las tipografías instaladas en el equipo.
- **Arrastrar y soltar:** las imágenes caen donde se sueltan, y lo pegado aparece bajo el cursor.
- **Formas 3D:** sólidos, figuras, modelos y garabatos que se crean arrastrando sobre el lienzo.
- **Vista 3D** con cámara en perspectiva.
- **Selección, recorte y selección mágica** para separar un objeto del fondo.
- Efectos de luz y tamaño del lienzo, con deshacer y rehacer.
- Abre y guarda PNG, JPG, WebP y proyectos propios `.o3dp`.
- **Español e inglés:** usa el idioma de Windows y se puede cambiar en Menú → Configuración → Idioma.

Al abrirla aparece una pantalla de bienvenida (Nuevo, Abrir, Pegar) que se puede desactivar.

## Capturas

| Pinceles | Formas 3D |
| --- | --- |
| ![Los trazos de cada pincel](docs/pinceles.png) | ![Objetos 3D sobre un dibujo](docs/formas3d.png) |
| **Vista 3D** | **Selección mágica** |
| ![La misma escena vista en perspectiva](docs/vista3d.png) | ![Recorte automático de una casa](docs/seleccion-magica.png) |

## Ejecutar

Hace falta [Node.js](https://nodejs.org/).

    npm install
    npm start

## Crear el ejecutable

    npm run dist

En `dist/` quedan el instalador (`Open3DP-Instalar-x.y.z.exe`) y una versión portable. No están firmados, así que Windows puede mostrar un aviso al abrirlos.

## Usarlo como programa predeterminado

Solo el instalador registra los formatos. Después de instalar: clic derecho en una imagen → **Abrir con** → **Elegir otra aplicación** → Open3DP → **Siempre**. Hay que repetirlo por cada formato (`.png`, `.jpg`, `.webp`).

`Ctrl+S` sobrescribe la imagen abierta en su mismo formato.

## Ratón y selección

- Rueda: zoom hacia el puntero.
- Botón derecho o central, o Espacio + arrastrar: mover la vista. Sobre un objeto 3D, el botón derecho lo gira.
- Seleccionar: arrastrar marca un rectángulo; la selección se mueve, se estira y se gira (Mayús ajusta a 15°). `Ctrl+A` selecciona todo.

## Selección mágica

1. Ajustá el cuadro alrededor del objeto y pulsá **Siguiente**.
2. Corregí el recorte marcando con **Agregar** o **Eliminar**.
3. **Listo** lo separa como selección; con *Relleno automático de fondo* se tapa el hueco.

## Objetos 3D y Vista 3D

- Elegí una figura y arrastrá en el lienzo para crearla (Mayús mantiene las proporciones).
- Controles redondos: arriba gira en el plano, derecha inclina, abajo gira de lado, izquierda cambia la profundidad.
- Vista 3D: botón derecho (o arrastrar el fondo) orbita, rueda acerca, botón central desplaza. Los objetos se pueden mover y editar ahí.

## Estructura

Electron, con HTML, CSS y JavaScript sin frameworks.

- `main.js`, `preload.js`: ventana de Electron, guardado y portapapeles.
- `src/index.html`, `src/estilo.css`: distribución de la interfaz.
- `src/idioma.js`: textos en español e inglés.
- `src/app.js`: documento, historial, vista y archivos.
- `src/pinceles.js`: motor de trazos de cada pincel.
- `src/objetos3d.js`: controles de los objetos 3D y la Vista 3D.
- `src/magica.js`, `src/segmentar.js`: selección mágica y recorte automático.
- `src/herramientas.js`: formas, texto, selección, recorte y puntero.
- `src/bienvenida.js`: pantalla de inicio y arranque con un archivo.
- `src/paneles.js`: barras, panel derecho, menú y atajos.
- `src/render3d.js`: sólidos, modelos, garabatos y texto 3D (WebGL).
- `src/iconos.js`: iconos propios y contornos de las formas.

## Limitaciones actuales

- En la Vista 3D se editan los objetos, pero no se pinta.
- Los objetos 3D quedan encima de la pintura y no se puede pintar sobre ellos.
- Las curvas tienen una forma fija; no se editan sus puntos.
- La selección mágica se basa en el color: con fondos parecidos al objeto hay que corregir a mano.
- Sin firma digital.
- Al sobrescribir una foto se pierden sus metadatos (EXIF) y, si era un WebP animado, la animación.
