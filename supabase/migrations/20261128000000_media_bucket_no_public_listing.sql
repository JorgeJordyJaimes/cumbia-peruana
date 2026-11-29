-- ============================================================================
-- MEDIA: EVITAR LA ENUMERACIÓN PÚBLICA DE OBJETOS
-- ============================================================================
-- El bucket `media` sigue siendo público para servir imágenes por
-- /storage/v1/object/public/**, que no evalúa RLS. Lo que se restringe es el
-- endpoint de listado (`storage.objects` SELECT), que sí evalúa RLS y permitía
-- a anon enumerar todas las claves, incluidas las portadas subidas para
-- borradores editoriales. La lectura por URL pública sigue funcionando para
-- las imágenes ya publicadas; las claves de borradores dejan de ser
-- enumerables y, con nombres opacos, tampoco son adivinables.
-- ============================================================================

DROP POLICY IF EXISTS "Acceso de lectura pública para media" ON storage.objects;
DROP POLICY IF EXISTS "Lectura de objetos media solo admin" ON storage.objects;

CREATE POLICY "Lectura de objetos media solo admin"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'media' AND public.is_admin());
