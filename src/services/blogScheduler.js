const { pool } = require('../db/connection')

const INTERVALO_MS = 60 * 1000 // revisa cada minuto

async function publicarProgramados() {
  try {
    const [result] = await pool.execute(
      `UPDATE blog_posts
       SET publicado = 1, fecha_publicacion = fecha_programada, fecha_programada = NULL
       WHERE publicado = 0 AND fecha_programada IS NOT NULL AND fecha_programada <= NOW()`
    )
    if (result.affectedRows > 0) {
      console.log(`📰 ${result.affectedRows} post(s) programado(s) publicado(s) automáticamente`)
    }
  } catch (err) {
    console.error('Error al publicar posts programados:', err)
  }
}

function iniciarScheduler() {
  publicarProgramados()
  setInterval(publicarProgramados, INTERVALO_MS)
}

module.exports = { iniciarScheduler }
