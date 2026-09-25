-- ============================================================
-- Migración: publicación programada de posts del blog
-- Ejecutar una sola vez sobre una base de datos ya existente
-- (si es una instalación nueva, database/schema.sql ya incluye esto)
-- ============================================================

USE asiste_ing_db;

ALTER TABLE blog_posts
  ADD COLUMN fecha_programada DATETIME NULL AFTER publicado;

ALTER TABLE blog_posts
  ADD INDEX idx_programada (fecha_programada);
