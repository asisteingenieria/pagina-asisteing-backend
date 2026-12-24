// Convierte los bloques del editor (párrafos, subtítulos, listas e imágenes)
// en el HTML que se guarda en blog_posts.contenido.
// Todo el texto se escapa aquí: el frontend público lo inserta como HTML.

class ErrorContenido extends Error {}

const MAX_BLOQUES  = 300
const MAX_IMAGENES = 30
const POSICIONES   = ['completa', 'izquierda', 'derecha']
const URL_IMAGEN   = /^(\/uploads\/blog\/[\w.-]+|https?:\/\/[^\s"'<>]+)$/i

function escapar(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// Formato permitido dentro del texto: **negrita** y [texto](enlace)
function formatoEnLinea(texto) {
  return escapar(texto)
    .replace(
      /\[([^\]\n]+)\]\(((?:https?:\/\/|mailto:|tel:|\/(?!\/))[^\s)]*)\)/gi,
      (_m, etiqueta, url) => {
        const externo = /^https?:/i.test(url) ? ' target="_blank" rel="noopener noreferrer"' : ''
        return `<a href="${url.replace(/\*/g, '%2A')}"${externo}>${etiqueta}</a>`
      }
    )
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
}

function textoDe(valor) {
  return typeof valor === 'string' ? valor.replace(/\r\n?/g, '\n').trim() : ''
}

function figura({ url, alt, pie }, posicion) {
  const textoPie = textoDe(pie)
  return `<figure class="blog-img blog-img--${posicion}">` +
    `<img src="${escapar(url)}" alt="${escapar(textoDe(alt))}" loading="lazy">` +
    (textoPie ? `<figcaption>${escapar(textoPie)}</figcaption>` : '') +
    '</figure>'
}

const renderizadores = {
  // Una línea en blanco separa párrafos; un salto simple se conserva como <br>
  parrafo: b => textoDe(b.texto)
    .split(/\n\s*\n/)
    .filter(Boolean)
    .map(p => `<p>${formatoEnLinea(p.trim()).replace(/\n/g, '<br>')}</p>`)
    .join('\n'),

  subtitulo: b => {
    const texto = textoDe(b.texto).replace(/\n/g, ' ')
    const tag   = Number(b.nivel) === 3 ? 'h3' : 'h2'
    return texto ? `<${tag}>${formatoEnLinea(texto)}</${tag}>` : ''
  },

  lista: b => {
    const items = (Array.isArray(b.items) ? b.items : []).map(textoDe).filter(Boolean)
    const tag   = b.ordenada ? 'ol' : 'ul'
    return items.length
      ? `<${tag}>${items.map(i => `<li>${formatoEnLinea(i).replace(/\n/g, '<br>')}</li>`).join('')}</${tag}>`
      : ''
  },

  imagenes: (b, n) => {
    const imagenes = Array.isArray(b.imagenes) ? b.imagenes : []
    if (imagenes.length > MAX_IMAGENES) {
      throw new ErrorContenido(`El bloque ${n} supera el máximo de ${MAX_IMAGENES} imágenes`)
    }
    if (imagenes.some(i => typeof i?.url !== 'string' || !URL_IMAGEN.test(i.url))) {
      throw new ErrorContenido(`El bloque ${n} tiene una imagen con una dirección inválida`)
    }
    if (!imagenes.length) return ''
    if (imagenes.length === 1) {
      return figura(imagenes[0], POSICIONES.includes(b.posicion) ? b.posicion : 'completa')
    }
    return `<div class="blog-galeria">${imagenes.map(i => figura(i, 'completa')).join('')}</div>`
  },
}

function bloquesAHtml(bloques) {
  if (!Array.isArray(bloques)) throw new ErrorContenido('El contenido debe ser una lista de bloques')
  if (bloques.length > MAX_BLOQUES) throw new ErrorContenido(`Máximo ${MAX_BLOQUES} bloques por post`)

  return bloques.map((b, i) => {
    if (!b || !Object.hasOwn(renderizadores, b.tipo)) {
      throw new ErrorContenido(`El bloque ${i + 1} tiene un tipo no válido`)
    }
    return renderizadores[b.tipo](b, i + 1)
  }).filter(Boolean).join('\n')
}

module.exports = { bloquesAHtml, ErrorContenido }
