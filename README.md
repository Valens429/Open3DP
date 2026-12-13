![Open3DP: dibujá en 2D y sumá objetos 3D](docs/portada.png)

# Open3DP (O3DP)

Editor de dibujo 2D y 3D para Windows, con una organización inspirada en Paint 3D, el programa que Microsoft dejó de ofrecer. Es un proyecto independiente, sin relación con Microsoft.

## Qué hace

- **Pinceles:** marcador, pluma, óleo, acuarela, píxel, lápiz, borrador, crayón, aerosol y relleno.
- **Formas 2D y texto**, también en 3D.
- **Formas 3D:** sólidos, figuras, modelos y garabatos que se crean arrastrando sobre el lienzo.
- **Vista 3D** con cámara en perspectiva.
- **Selección, recorte y selección mágica** para separar un objeto del fondo.
- Efectos de luz y tamaño del lienzo, con deshacer y rehacer.
- Proyectos propios `.o3dp` y exportación de imágenes.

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

El `.exe` portable queda en `dist/`. No está firmado, así que Windows puede mostrar un aviso al abrirlo.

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
- `src/app.js`: documento, historial, vista y archivos.
- `src/pinceles.js`: motor de trazos de cada pincel.
- `src/objetos3d.js`: controles de los objetos 3D y la Vista 3D.
- `src/magica.js`, `src/segmentar.js`: selección mágica y recorte automático.
- `src/herramientas.js`: formas, texto, selección, recorte y puntero.
- `src/paneles.js`: barras, panel derecho, menú y atajos.
- `src/render3d.js`: sólidos, modelos, garabatos y texto 3D (WebGL).
- `src/iconos.js`: iconos propios y contornos de las formas.

## Limitaciones actuales

- En la Vista 3D se editan los objetos, pero no se pinta.
- Los objetos 3D quedan encima de la pintura y no se puede pintar sobre ellos.
- Las curvas tienen una forma fija; no se editan sus puntos.
- La selección mágica se basa en el color: con fondos parecidos al objeto hay que corregir a mano.
- Sin icono propio ni firma digital.
