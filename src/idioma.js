// Español e inglés. El texto en español es la clave; `tr` devuelve el que toca.
'use strict';

const CLAVE_IDIOMA = 'open3dp.idioma';
// Sin elección guardada se usa el idioma del sistema.
const idioma = localStorage.getItem(CLAVE_IDIOMA) ?? (navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en');

const INGLES = {
  // Barras y menú
  'Sin título': 'Untitled', 'Menú': 'Menu', 'Pegar': 'Paste', 'Pegar (Ctrl+V)': 'Paste (Ctrl+V)',
  'Deshacer': 'Undo', 'Deshacer (Ctrl+Z)': 'Undo (Ctrl+Z)', 'Historial': 'History', 'Rehacer': 'Redo', 'Rehacer (Ctrl+Y)': 'Redo (Ctrl+Y)',
  'Mostrar u ocultar nombres': 'Show or hide labels', 'Seleccionar': 'Select', 'Recortar': 'Crop', 'Selección mágica': 'Magic select',
  'Separa un objeto del fondo': 'Separates an object from the background', 'Vista 3D': '3D view', 'Alejar': 'Zoom out', 'Acercar': 'Zoom in',
  'Más': 'More', 'Ajustar a la ventana': 'Fit to window',
  'Arrastra para dibujar la forma. Con Shift mantiene proporciones.': 'Drag to draw the shape. Hold Shift to keep its proportions.',
  'Iniciar grabación': 'Start recording', 'Activado': 'On', 'Desactivado': 'Off', 'Exportar como video': 'Export as video',
  'Atrás': 'Back', 'Nuevo': 'New', 'Abrir': 'Open', 'Insertar': 'Insert', 'Guardar': 'Save', 'Guardar como': 'Save as', 'Imprimir': 'Print',
  'Compartir': 'Share', 'Configuración': 'Settings', 'Aprendizaje': 'Learn', 'Examinar archivos': 'Browse files',
  'Añade una imagen sobre el dibujo actual.': 'Adds an image on top of the current drawing.', 'Proyecto Open3DP (.o3dp)': 'Open3DP project (.o3dp)',
  'Imagen': 'Image', 'Copiar imagen al portapapeles': 'Copy image to clipboard', 'Idioma': 'Language',
  'El idioma cambiará al volver a abrir Open3DP.': 'The language will change the next time you open Open3DP.',
  'Mostrar la bienvenida al iniciar': 'Show the welcome screen at startup', 'Mostrar el reflejo bajo el lienzo': 'Show the reflection under the canvas',
  // Bienvenida
  'Cerrar (Esc)': 'Close (Esc)', 'Mostrar al iniciar': 'Show at startup', 'No hay ninguna imagen en el portapapeles.': 'There is no image in the clipboard.',
  // Atajos
  'Deshacer y rehacer': 'Undo and redo', 'Copiar, cortar y pegar': 'Copy, cut and paste', 'Supr': 'Del', 'Eliminar la selección': 'Delete the selection',
  'Fijar o cancelar': 'Apply or cancel', 'Abrir y guardar': 'Open and save', 'Rueda': 'Wheel', 'Zoom hacia el puntero': 'Zoom toward the pointer',
  'Botón derecho o central': 'Right or middle button', 'Mover la vista (también Espacio + arrastrar)': 'Pan the view (also Space + drag)',
  'Seleccionar todo': 'Select all', 'Proporciones en formas; girar objetos 3D': 'Keep proportions; rotate 3D objects', 'Clic derecho': 'Right click',
  'Girar un objeto 3D': 'Rotate a 3D object',
  // Avisos
  'No se pudo guardar el archivo.': 'The file could not be saved.', 'No se pudo abrir el archivo.': 'The file could not be opened.',
  'La imagen era muy grande y se redujo a 4096 px. Al guardar se creará una copia.': 'The image was very large and was reduced to 4096 px. Saving will create a copy.',
  '¿Quieres guardar tu trabajo?': 'Do you want to save your work?', 'No guardar': "Don't save",
  'Algunos cambios realizados a {ruta} no se guardaron.': 'Some changes to {ruta} were not saved.',
  'Este dibujo todavía no se guardó.': 'This drawing has not been saved yet.',
  // Pinceles y color
  'Pinceles': 'Brushes', 'Marcador': 'Marker', 'Pluma de caligrafía (según la velocidad)': 'Calligraphy pen (follows speed)', 'Pincel de óleo': 'Oil brush',
  'Acuarela': 'Watercolor', 'Lápiz de píxeles': 'Pixel pencil', 'Lápiz': 'Pencil', 'Borrador': 'Eraser', 'Crayón': 'Crayon', 'Aerosol': 'Spray can', 'Relleno': 'Fill',
  'Grosor y opacidad': 'Thickness and opacity', 'Grosor': 'Thickness', 'Opacidad': 'Opacity', 'píxeles': 'pixels', 'Color': 'Color',
  'Color personalizado': 'Custom color', 'Tipo de relleno': 'Fill type', 'Color (predeterminado)': 'Color (default)', 'Transparente': 'Transparent', 'Tolerancia': 'Tolerance', 'Cuentagotas': 'Eyedropper',
  // Formas
  'Formas 2D': '2D shapes', 'Formas': 'Shapes', 'Línea y curva': 'Line and curve', 'Formas en 2D': '2D shapes', 'Relleno y trazo': 'Fill and outline', 'Contorno': 'Outline',
  'Arrastra en el lienzo. Con Shift la forma mantiene proporciones.': 'Drag on the canvas. Hold Shift to keep the proportions.',
  linea: 'line', arco: 'arc', onda: 'wave', zigzag: 'zigzag', elipse: 'ellipse', capsula: 'capsule', rect: 'rectangle', redondeado: 'rounded rectangle',
  triangulo: 'triangle', pentagono: 'pentagon', hexagono: 'hexagon', rombo: 'diamond', rectangulo: 'right triangle', flecha: 'arrow', punta: 'arrowhead',
  sector: 'sector', estrella: 'star', explosion: 'burst', globo: 'speech bubble', nube: 'cloud', equis: 'cross', visto: 'check mark', luna: 'moon',
  bandera: 'flag', rayo: 'lightning', corazon: 'heart',
  // 3D
  'Formas 3D': '3D shapes', 'Garabato en 3D': '3D doodle', 'Objetos en 3D': '3D objects', 'Modelos 3D': '3D models', 'Grosor del garabato': 'Doodle thickness',
  'Tubo': 'Tube', 'Borde suave': 'Soft edge', 'Borde afilado': 'Sharp edge', 'Cubo': 'Cube', 'Esfera': 'Sphere', 'Semiesfera': 'Hemisphere', 'Cono': 'Cone',
  'Pirámide': 'Pyramid', 'Cilindro': 'Cylinder', 'Cápsula': 'Capsule', 'Cilindro curvo': 'Curved cylinder', 'Rosquilla': 'Donut',
  'Hombre': 'Man', 'Mujer': 'Woman', 'Perro': 'Dog', 'Gato': 'Cat', 'Pez': 'Fish',
  'Elige una figura y arrastra en el lienzo para crearla. Los garabatos se dibujan. El grosor del tubo es el del pincel.': 'Pick a shape and drag on the canvas to create it. Doodles are drawn. The tube uses the brush thickness.',
  'Tamaño y giro': 'Size and rotation', 'Tamaño': 'Size', 'Girar X': 'Rotate X', 'Girar Y': 'Rotate Y', 'Girar Z': 'Rotate Z', 'Profundidad': 'Depth',
  // Texto
  'Texto': 'Text', 'Tipo de texto': 'Text type', 'Texto 2D': '2D text', 'Texto 3D': '3D text', 'Formato': 'Format', 'Color del texto': 'Text color', 'Tipografía': 'Font',
  'Negrita': 'Bold', 'Cursiva': 'Italic', 'Subrayado': 'Underline', 'Alinear': 'Align', 'Relleno de fondo': 'Background fill',
  'Haz clic en el lienzo, escribe y haz clic fuera para fijar el texto. Esc cancela.': 'Click the canvas, type, and click outside to place the text. Esc cancels.',
  // Efectos y lienzo
  'Efectos': 'Effects', 'Filtrar': 'Filter', 'Personalizado': 'Custom', 'Predeterminado': 'Default', 'Rueda de iluminación': 'Lighting wheel',
  'Lienzo': 'Canvas', 'Color de fondo': 'Background color', 'Mostrar el lienzo': 'Show canvas', 'Lienzo transparente': 'Transparent canvas',
  'Cambiar el tamaño del lienzo': 'Resize canvas', 'Ancho': 'Width', 'Altura': 'Height', 'Bloquear relación de aspecto': 'Lock aspect ratio',
  'Cambiar el tamaño de la imagen con el lienzo': 'Resize image with canvas', 'Píxeles': 'Pixels', 'Porcentaje': 'Percent', 'Girar y voltear': 'Rotate and flip',
  'Girar a la izquierda': 'Rotate left', 'Girar a la derecha': 'Rotate right', 'Voltear horizontalmente': 'Flip horizontally', 'Voltear verticalmente': 'Flip vertically',
  // Selección
  'Ayuda': 'Help', 'Copiar y cortar': 'Copy and cut', 'Copiar y eliminar': 'Copy and delete', 'Voltear': 'Flip', 'Copiar': 'Copy', 'Cortar': 'Cut',
  'Eliminar': 'Remove', 'Duplicar': 'Duplicate', 'Horizontal': 'Horizontal', 'Vertical': 'Vertical', 'Girar 90°': 'Rotate 90°',
  'Selección<br>mágica': 'Magic<br>select', 'Hacer 3D': 'Make 3D', 'Seleccionar<br>todo': 'Select<br>all',
  'Arrastra para marcar un área rectangular o haz clic en un objeto 3D. Mueve la selección, cambia su tamaño con los cuadrados y gírala con el asa redonda. Enter la fija y Esc también.': 'Drag to mark a rectangle or click a 3D object. Move the selection, resize it with the squares and rotate it with the round handle. Enter or Esc applies it.',
  'Aplicar recorte': 'Apply crop', 'Cancelar': 'Cancel',
  // Selección mágica
  'Seleccionar un área para recortar': 'Select an area to cut out',
  'Arrastra las esquinas o los lados del cuadro azul hacia dentro para mostrarnos en qué debemos centrarnos.': 'Drag the corners or sides of the blue box inward to show us what to focus on.',
  'Siguiente': 'Next', 'Recortando…': 'Cutting out…', 'Restringir el recorte': 'Refine the cutout', 'Agregar': 'Add',
  '¿Te falta alguna cosa? Marca las áreas no seleccionadas para agregarlas al recorte.': 'Missing something? Mark unselected areas to add them to the cutout.',
  '¿Sobra alguna cosa? Marca las áreas que quieras quitar del recorte.': 'Something extra? Mark the areas you want removed from the cutout.',
  'Relleno automático de fondo': 'Autofill background', 'Listo': 'Done',
  // Nombres de archivo
  'proyecto': 'project', 'dibujo': 'drawing', 'grabacion': 'recording',
};

const tr = texto => (idioma === 'en' && Object.hasOwn(INGLES, texto) ? INGLES[texto] : texto);

function cambiarIdioma(nuevo, puedeRecargar) {
  localStorage.setItem(CLAVE_IDIOMA, nuevo);
  if (puedeRecargar) location.reload();
  else alert(tr('El idioma cambiará al volver a abrir Open3DP.'));
}

// Traduce lo que ya está escrito en la página (este script carga antes que los demás).
document.documentElement.lang = idioma;
window.escritorio?.idioma(idioma);
if (idioma === 'en') {
  const nodos = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = nodos.nextNode(); n; n = nodos.nextNode()) {
    const s = n.textContent.trim();
    if (s && tr(s) !== s) n.textContent = n.textContent.replace(s, tr(s));
  }
  for (const e of document.querySelectorAll('[title]')) e.setAttribute('title', tr(e.getAttribute('title')));
}
