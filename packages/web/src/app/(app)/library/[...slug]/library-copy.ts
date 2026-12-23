import type { LibraryItem } from '@contentskills/api-schema';

/**
 * What the library says to the person, and the requests they copy for their agent. The catalog's own `usage`
 * text and storyboard snippets are written for the agent, which reads them itself through the MCP server.
 */
interface CategoryCopy {
  /** What it is for, in the item's window. */
  purpose: string;
  /** How a request names one of these, with its article. */
  noun: string;
  /** What the person completes: the parts in [brackets]. */
  details: string;
  /** How a request names the whole category, when the agent is to choose. */
  plural: string;
}

const SAID = 'Ponlo cuando digo: «[frase]».';
const EFFECT: CategoryCopy = { purpose: 'Un momento llamativo ya preparado. Úsalo pocas veces, donde quieras captar la atención.', noun: 'el efecto', details: SAID, plural: 'los efectos' };
const OVERLAY: CategoryCopy = { purpose: 'Un gráfico que aparece encima de tu video mientras hablas.', noun: 'el gráfico superpuesto', details: `${SAID}\nTexto o datos que debe mostrar: [tu texto].`, plural: 'los gráficos superpuestos' };

const COPY: Record<string, CategoryCopy> = {
  captions: { purpose: 'Cambia cómo se ven las palabras en pantalla mientras hablas.', noun: 'el estilo de subtítulos', details: 'Úsalo en todo el video.', plural: 'los estilos de subtítulos' },
  d3: { purpose: 'Muestra un dato o una comparación con un gráfico animado.', noun: 'el gráfico', details: `${SAID}\nDatos que debe mostrar: [tus datos].`, plural: 'los gráficos de datos' },
  effects: { purpose: 'Cambia el color o la textura de la imagen, en todo el video o solo en una parte.', noun: 'el filtro', details: 'Aplícalo en: [todo el video, o la parte donde digo «…»].', plural: 'los filtros' },
  transitions: { purpose: 'Une dos escenas con un corte animado.', noun: 'la transición', details: 'Úsala en el corte donde paso de [escena] a [escena].', plural: 'las transiciones' },
  overlays: OVERLAY,
  hud: OVERLAY,
  text: { purpose: 'Hace aparecer una palabra o un título con movimiento.', noun: 'la animación de texto', details: 'Ponla cuando digo: «[frase]».\nTexto que debe mostrar: [tu texto].', plural: 'las animaciones de texto' },
  lottie: { purpose: 'Una animación pequeña para acompañar o resaltar algo.', noun: 'la animación', details: 'Ponla cuando digo: «[frase]».', plural: 'las animaciones pequeñas' },
  three: { purpose: 'Una escena en tres dimensiones, como fondo o para ilustrar una idea.', noun: 'la escena 3D', details: 'Ponla cuando digo: «[frase]».', plural: 'las escenas 3D' },
  scenes: { purpose: 'Una escena completa con el estilo del tema.', noun: 'la escena', details: 'Ponla cuando digo: «[frase]».\nTexto que debe mostrar: [tu texto].', plural: 'las escenas' },
  fonts: { purpose: 'Cambia la letra de los textos del video.', noun: 'la tipografía', details: 'Úsala en: [los títulos, o todos los textos].', plural: 'las tipografías' },
  sfx: { purpose: 'Un sonido corto para acompañar un movimiento o un corte.', noun: 'el efecto de sonido', details: SAID, plural: 'los efectos de sonido' },
  music: { purpose: 'Música de fondo para acompañar tu voz.', noun: 'la música', details: 'Ponla de fondo, más baja que mi voz.', plural: 'las pistas de música' },
  art: { purpose: 'Una imagen del tema para usar de fondo o como detalle.', noun: 'la imagen', details: 'Ponla cuando digo: «[frase]».', plural: 'las imágenes' },
  presenters: { purpose: 'Un personaje que mueve la boca al ritmo de la narración.', noun: 'el presentador', details: 'Ponlo al pie de mi video hecho desde un guion.', plural: 'los presentadores' },
  moments: EFFECT,
  signature: EFFECT,
  'element-fx': EFFECT,
  'edit-fx': EFFECT,
  'overlay-fx': { ...EFFECT, purpose: 'Un brillo o movimiento sutil que se pone sobre el video.' },
};
const OTHER: CategoryCopy = { purpose: 'Una pieza lista para usar en tu video.', noun: 'la pieza', details: 'Ponla cuando digo: «[frase]».', plural: 'las piezas' };
export const copyOf = (category: string): CategoryCopy => COPY[category] ?? OTHER;

export interface ThemeName {
  slug: string;
  name: string;
}
/** Categories that are the same in every theme: a request names no theme for them. */
const COMMON = new Set(['moments', 'signature', 'element-fx', 'edit-fx', 'overlay-fx', 'sfx', 'music', 'presenters']);
const from = ({ slug, name }: ThemeName) => (slug === 'shared' ? ' de la biblioteca compartida' : slug.startsWith('ui/') ? ` del kit ${name} (${slug})` : ` del tema ${name} (${slug})`);

const CHECK = 'Muéstrame cómo queda antes de hacer el video final.';

export const themeRequest = (theme: ThemeName) =>
  theme.slug.startsWith('ui/') ? `En mi video, usa las piezas${from(theme)} de la biblioteca de Video Studio.` : `En mi video, usa el tema ${theme.name} (${theme.slug}) de la biblioteca de Video Studio.`;

/** One item. The exact id goes in brackets: it is how the agent finds the piece. */
export function itemRequest(category: string, item: LibraryItem, theme: ThemeName): string {
  const { noun, details } = copyOf(category);
  const id = item.ref ?? item.id;
  const common = COMMON.has(category) || item.extra?.shared === true;
  return `En mi video, usa ${noun} «${id}»${common ? ' de la biblioteca compartida' : from(theme)} de Video Studio.\n${details}\n${CHECK}`;
}

/** The whole category: the agent looks at the options and proposes. */
export function categoryRequest(category: string, theme: ThemeName): string {
  return `Revisa ${copyOf(category).plural}${COMMON.has(category) ? ' de la biblioteca compartida' : from(theme)} de Video Studio.\nRecomiéndame cuáles van mejor con mi video, dónde usarías cada opción y por qué.\nEspera mi respuesta antes de aplicar cambios.`;
}

/** The Spanish name, or the catalog's own; many of those are ids ("glass-pill", "white_dip"), shown as words. */
export function displayName(item: Pick<LibraryItem, 'name' | 'nameEs'>): string {
  const words = item.nameEs ?? item.name.replace(/[-_]+/g, ' ').replace(/\bai\b/g, 'AI').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** The part of a description for people, and the part that lists settings for the agent. */
export function splitDescription(description: string | null): { text: string; settings: string } {
  if (!description) return { text: '', settings: '' };
  const at = description.search(/\b(?:Props|Options?)\b(?: \("props"\))?:/);
  return at < 0 ? { text: description, settings: '' } : { text: description.slice(0, at).trim(), settings: description.slice(at).trim() };
}

/** Spanish names for the catalog's groups (the filters). A name that is not here is shown as it is. */
export const GROUPS: Record<string, string> = {
  '3D mesh': 'Malla 3D', 'Above the head': 'Sobre la cabeza', Accent: 'Acento', Accents: 'Acentos', Antique: 'Antiguo', 'App chips': 'Etiquetas de apps', Art: 'Arte', Atmosphere: 'Atmósfera',
  Backdrops: 'Fondos', Backgrounds: 'Fondos', Balloons: 'Globos', Beat: 'Ritmo', Board: 'Pizarra', Book: 'Libro', 'Boxed serif': 'Serif con caja', 'Brush marks': 'Pinceladas', 'Build-up': 'Palabra por palabra', Burst: 'Estallido',
  'Call to action': 'Llamado a la acción', Callouts: 'Destacados', 'Calls to action': 'Llamados a la acción', Camera: 'Cámara', Canvas: 'Lienzo', Caption: 'Subtítulo', Captions: 'Subtítulos', Cards: 'Tarjetas', 'Cards & lists': 'Tarjetas y listas', Carousels: 'Carruseles', Cause: 'Causa', Chalk: 'Tiza', Charts: 'Gráficos', 'ChatGPT app': 'App de ChatGPT', 'Claude app': 'App de Claude',
  'Collage callouts and labels': 'Collage: etiquetas', 'Collage decor and frames': 'Collage: marcos', 'Collage numbers and data': 'Collage: datos', 'Collage social and app': 'Collage: redes y apps', Colour: 'Color', 'Command line': 'Línea de comandos', Compare: 'Comparar', Comparisons: 'Comparaciones', Concepts: 'Conceptos', Condensed: 'Condensada', Craft: 'Hecho a mano', Cues: 'Señales', Cut: 'Corte', 'Cut-up': 'Recortes', Cutaway: 'Pantalla completa', Cuts: 'Cortes',
  Damage: 'Desgaste', Dark: 'Oscuro', Data: 'Datos', Decay: 'Deterioro', Dense: 'Denso', Diagrams: 'Diagramas', Display: 'Para títulos', 'Display serif': 'Serif para títulos', Distortion: 'Distorsión', Distressed: 'Desgastada', Documents: 'Documentos', Drawings: 'Dibujos', 'Drawings: Marks': 'Dibujos: marcas', 'Drawings: Money': 'Dibujos: dinero', 'Drawings: Objects': 'Dibujos: objetos', 'Drawings: Tools and nature': 'Dibujos: herramientas y naturaleza', Drawn: 'Dibujado', 'Drawn marks': 'Marcas dibujadas', Drop: 'Caída',
  Echo: 'Eco', Edit: 'Edición', Elements: 'Elementos', 'End card': 'Cierre', Evidence: 'Pruebas', Explainers: 'Explicaciones', Figures: 'Cifras', Film: 'Película', Flows: 'Flujos', Frame: 'Marco', Frames: 'Marcos', Geometric: 'Geométrica', Glass: 'Vidrio', Glide: 'Deslizar', Glitch: 'Fallo digital', Glow: 'Brillo', Grotesque: 'Grotesca', Grounds: 'Fondos',
  HUD: 'Interfaz', Hand: 'A mano', Handwriting: 'Manuscrita', Headline: 'Titular', Heroes: 'Protagonistas', History: 'Historia', Hit: 'Golpe', Hits: 'Golpes', Hook: 'Gancho', Impact: 'Impacto', Impacts: 'Impactos', Interface: 'Interfaz', 'Interface and stickers': 'Interfaz y stickers', Italic: 'Cursiva', Keepsakes: 'Recuerdos', Kinetic: 'Con movimiento', Labels: 'Etiquetas', Layout: 'Composición', Lens: 'Lente', Lettering: 'Rotulación', Light: 'Luz', Lighting: 'Iluminación', Line: 'Línea', List: 'Lista', Lists: 'Listas', 'Local (free)': 'Local (gratis)', Lock: 'Bloqueo', Look: 'Aspecto', Loops: 'Bucles',
  Marker: 'Marcador', Marks: 'Marcas', Media: 'Medios', Metaphors: 'Metáforas', Meters: 'Medidores', Mono: 'Monoespaciada', Morph: 'Transformación', Motion: 'Movimiento', Moves: 'Movimientos', 'Name and type': 'Nombre y texto', Nature: 'Naturaleza', Notes: 'Notas', Numbers: 'Números', Object: 'Objeto', Objects: 'Objetos', 'Old print': 'Impresión antigua', 'On bone': 'Sobre fondo claro', 'On footage': 'Sobre el video', 'On paper': 'Sobre papel', 'On the picture': 'Sobre la imagen', 'One word': 'Una palabra', Overlay: 'Superposición', Overlays: 'Superposiciones',
  Page: 'Página', Pages: 'Páginas', Panels: 'Paneles', Paper: 'Papel', 'Paper and ink': 'Papel y tinta', Phosphor: 'Fósforo', 'Photo and paper': 'Foto y papel', Phrases: 'Frases', Pictures: 'Imágenes', Pixel: 'Píxel', Place: 'Lugar', Planners: 'Agendas', Plates: 'Placas', Pointers: 'Punteros', 'Pointers and frames': 'Punteros y marcos', Pop: 'Aparición', Pops: 'Apariciones', Print: 'Impresión', 'Print looks': 'Estilos impresos', Prints: 'Impresos', Proof: 'Prueba', Quiet: 'Discreto',
  Reactions: 'Reacciones', Readout: 'Lectura de datos', Readouts: 'Lecturas de datos', Record: 'Registro', 'Reel effects': 'Efectos de reel', 'Reel kit': 'Kit de reels', Result: 'Resultado', Reveal: 'Revelar', Reveals: 'Revelaciones', Rewards: 'Recompensas', Row: 'Fila', Rule: 'Línea', Rules: 'Líneas', Sans: 'Sin serifa', Scan: 'Escaneo', Scenes: 'Escenas', Scraps: 'Retazos', Screens: 'Pantallas', Sequences: 'Secuencias', Serif: 'Con serifa', Shared: 'Compartido', Shares: 'Proporciones', Signal: 'Señal', Signals: 'Señales', Signs: 'Letreros', Slate: 'Claqueta', 'Small print': 'Letra pequeña', 'Social and quotes': 'Redes y citas', Soft: 'Suave', Spring: 'Elástico',
  Stamp: 'Sello', 'Stamps and marks': 'Sellos y marcas', Status: 'Estado', 'Steps and lists': 'Pasos y listas', Stick: 'Fijo', Stories: 'Historias', Story: 'Historia', Strips: 'Tiras', Strokes: 'Trazos', Style: 'Estilo', Systems: 'Sistemas', Tape: 'Cinta', Tear: 'Rasgado', Text: 'Texto', Texture: 'Textura', 'This video': 'Este video', Time: 'Tiempo', 'Title cards': 'Títulos a pantalla completa', Titles: 'Títulos', 'Titles & tags': 'Títulos y etiquetas', 'Top line': 'Línea superior', Transitions: 'Transiciones', Type: 'Texto', 'Type-on': 'Se escribe solo', Typewriter: 'Máquina de escribir', UI: 'Interfaz',
  Wear: 'Desgaste', Wide: 'Ancha', 'Wide caps': 'Mayúsculas anchas', Window: 'Ventana', Windows: 'Ventanas', Word: 'Palabra', 'Word highlight': 'Palabra resaltada', Words: 'Palabras', Yours: 'Tuyos',
};
export const groupName = (group: string) => GROUPS[group] ?? group;
