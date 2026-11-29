# 06 · Seguridad, Políticas RLS y Protección de Datos Fonográficos

> **Propósito:** Especificar las directrices de seguridad, control de acceso basado en roles (RBAC), políticas de seguridad a nivel de fila (Row Level Security - RLS) en Supabase y custodia de la propiedad intelectual fonográfica.
> **Responde a:**
> - ¿Qué permisos de lectura y escritura tienen los usuarios anónimos frente a los administradores?
> - ¿Cómo están configuradas las políticas RLS en las tablas fonográficas y en el bucket de almacenamiento?
> - ¿Cómo se gestionan y protegen las claves y secretos del entorno (`.env.local`)?
> - ¿Qué medidas legales y técnicas impiden la distribución no autorizada de fonogramas protegidos?
> **Fuente principal de:** Políticas RLS de PostgreSQL, permisos de PostgREST, reglas de seguridad de Supabase Storage y protocolo de custodia de datos.
> **No contiene (ver):**
> - Estructura física y llaves de las tablas → [modelo-de-datos.md](../03-arquitectura/modelo-de-datos.md)
> - Variables de entorno y despliegue → [despliegue.md](../05-entorno-y-operacion/despliegue.md)
> - Decisiones arquitectónicas sobre audio → [decisiones.md](../03-arquitectura/decisiones.md)
> **Depende de:**
> - [arquitectura.md](../03-arquitectura/arquitectura.md)
> - [dominio.md](../01-proyecto/dominio.md)
> **Entregar a otra IA para:** Auditar vulnerabilidades en políticas RLS, verificar fugas de credenciales en commits o configurar roles de usuario en Supabase Auth.
> **Estado:** VIGENTE · **Última revisión:** 2026-11-22 · **Describe la versión:** 2026-11-22

---

## 1. Inventario de Datos Sensibles y Credenciales

| Recurso / Dato | Clasificación | Dónde Vive | Nivel de Exposición Permitido |
| :--- | :--- | :--- | :--- |
| **`NEXT_PUBLIC_SUPABASE_URL`** | Público | `.env.local`, Vercel | Público (embebido en el bundle cliente). |
| **`NEXT_PUBLIC_SUPABASE_ANON_KEY`** | Público Restringido | `.env.local`, Vercel | Público, limitado estrictamente por políticas RLS. |
| **`SUPABASE_ACCESS_TOKEN`** | Secreto Crítico | `.env.local` (Local admin) | Estrictamente privado. Prohibido en Vercel o en Git. |
| **Contraseñas de Administrador** | Secreto Crítico | Supabase Auth (Vault) | Cifrado con algoritmo bcrypt/Argon2 en Supabase. |
| **Metadatos Fonográficos** | Patrimonio Público | Tablas PostgreSQL | Lectura pública abierta para toda la comunidad. |
| **Archivos de Audio Comercial** | Prohibido (`INV-011`, `DEC-006`) | Fuera del sistema | No se almacenan en el sistema bajo ninguna circunstancia. |

---

## 2. Matriz de Roles y Control de Acceso (RBAC)

El acceso a los recursos de Supabase se segmenta en tres roles principales:

| Rol Supabase | Ámbito de Operación | Permisos en Tablas Fonográficas | Permisos en Bucket `media` |
| :--- | :--- | :--- | :--- |
| **`anon` (Visitante Web)** | Navegación pública, DJs, coleccionistas | Solo `SELECT` en tablas maestras y relacionales. Sin mutaciones. | Solo `SELECT` de portadas WebP vía CDN. |
| **`authenticated` (Usuario)** | Cuenta creada en Supabase Auth | `SELECT`; las mutaciones dependen de `public.is_admin()`. | Sin mutaciones salvo que `public.is_admin()` sea verdadero. |
| **`service_role` (Script)** | Scripts de ingesta masiva (`db:poblar`) | Bypass de RLS para mantenimiento y sincronización. | Control total administrativo. |

> **Regla de oro:** `authenticated` no equivale a administrador. La migración `20261122000000_admin_rls_hardening.sql` introduce `public.is_admin()` y restringe todas las mutaciones al correo/rol autorizado.

---

## 3. Políticas de Seguridad a Nivel de Fila (RLS)

### 3.1 Tablas Fonográficas (`Albumes`, `Temas`, `Grupos`, `Personas`, etc.)
- **Lectura Pública Garantizada:** Todas las tablas maestras cuentan con políticas RLS que otorgan permiso de lectura (`SELECT`) al rol público `anon`.
  ```sql
  CREATE POLICY "Acceso público de lectura a Albumes"
  ON Albumes FOR SELECT
  TO anon, authenticated
  USING (true);
  ```
- **Modificación Protegida:** Las mutaciones (`INSERT`, `UPDATE`, `DELETE`) están restringidas al administrador real:
  ```sql
  CREATE POLICY "Albumes solo admin"
  ON Albumes FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
  ```

### 3.2 Bucket de Almacenamiento (`media`)
- **Acceso Público:** Lectura pública de objetos permitida sin token para alimentar el CDN y la visualización de carátulas en el navegador.
- **Listado de objetos restringido:** la política `SELECT` de `storage.objects` exige `authenticated` + `public.is_admin()` (`20261128000000_media_bucket_no_public_listing.sql`). El bucket sigue sirviendo imágenes por `/storage/v1/object/public/**`, pero `anon` ya no puede enumerar claves de borradores. Los nombres de objeto son opacos (UUID) y no incluyen slugs editoriales.
- **Inserción Filtrada por MIME y administrador:**
  ```sql
  CREATE POLICY "Subida de archivos en media para admin"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'media' AND
    public.is_admin()
  );
  ```

> **Estado verificado:** el registro público de Supabase Auth está deshabilitado (`disable_signup: true`). El login por correo permanece activo para las cuentas existentes. RLS además restringe todas las mutaciones a `public.is_admin()`.

> **Borradores editoriales:** `personas.biografia` solo recibe el contenido de un informe pericial cuando `estado = 'publicado'`. El editor ya no replica borradores a la columna pública, por lo que `/informes`, `/informes/[id]` y el RPC genealógico anónimo no exponen texto no publicado.

---

## 4. Custodia Patrimonial y Propiedad Intelectual (`INV-011`, `DEC-006`)

Para proteger la viabilidad jurídica del proyecto y respetar la legislación peruana e internacional sobre derechos de autor y derechos conexos de los productores fonográficos:
1. **Ausencia Absoluta de Streaming de Audio:** Kumbia Sound no aloja ni distribuye archivos de música digitalizada (`.mp3`, `.wav`, `.aac`).
2. **Naturaleza de Archivo Documental:** La plataforma documenta la existencia material de las piezas, los créditos periciales de autoría, los directores, las matrices y las medidas acústicas (BPM y Camelot) con fines estrictamente educativos, musicológicos y de consulta técnica.
3. **Enlaces Externos:** Toda referencia sonora se realiza mediante enlaces a las plataformas oficiales de los sellos o canales del autor en YouTube / Spotify.

---

## 5. Procedimiento ante Incidentes de Seguridad

Si se sospecha la filtración de una clave o compromiso de cuenta:
1. **Revocación Inmediata de Tokens:** Ingrese a Supabase Dashboard (*Project Settings -> API*) y regenere el `ANON_KEY` o revoque el `SUPABASE_ACCESS_TOKEN`.
2. **Actualización de Variables en Vercel:** Reemplace de inmediato las claves en las variables de entorno de producción de Vercel y ejecute un redespliegue.
3. **Auditoría de Registros de Acceso:** Examine la pestaña *Database -> Logs* en Supabase para verificar si se ejecutaron mutaciones no autorizadas en el catálogo fonográfico.

---

## 6. Endurecimiento en Capa Web y Frontend (Hardening)

1. **Mitigación de Stored XSS en JSON-LD (`src/components/seo/json-ld.tsx`):**
   - Serialización segura de datos estructurados Schema.org escapando `<` a `\u003c` para neutralizar el cierre prematuro del tag `<script>` mediante inyecciones en títulos o comentarios periciales.
2. **Validación de Protocolos en Renderizador de Markdown (`src/features/blog/components/markdown-renderer.tsx`):**
   - Filtro estricto `isSafeUrl` que restringe enlaces a esquemas seguros (`http:`, `https:`, `mailto:`, `tel:` y rutas relativas), neutralizando vectores de ejecución como `javascript:` o `data:`.
3. **Cabeceras HTTP de Seguridad (`next.config.ts`):**
   - `X-Frame-Options: DENY` (prevención de ataques de clickjacking).
   - `X-Content-Type-Options: nosniff` (prevención de confusión y sniffing de tipo MIME).
   - `Referrer-Policy: strict-origin-when-cross-origin` (protección contra fuga de URLs referenciales).
   - `Permissions-Policy: camera=(), microphone=(), geolocation=()` (restricción de capacidades de hardware innecesarias).
   - `poweredByHeader: false` (eliminación de la cabecera `X-Powered-By: Next.js` para evitar perfilado del framework).
4. **Sanitización de enlaces editoriales (`isSafeHref`):** Radar e Informes solo renderizan enlaces `http(s)` o rutas internas; valores `javascript:` o `data:` se degradan a texto o a `/vinilos`.
5. **Validación y Sanitización en Pipeline de Imágenes (`src/features/storage/components/image-uploader.tsx`):**
   - Restricción estricta de tipos MIME a formatos ráster seguros (`image/jpeg`, `image/png`, `image/webp`), bloqueando archivos SVG ejecutables.
   - Límite de tamaño en memoria a 15 MB antes de procesamiento en Canvas API para prevenir caídas por agotamiento de recursos (DoS en cliente).
   - Sanitización de rutas y nombres de archivo eliminando secuencias de cruce de directorios (`../`) y caracteres no alfanuméricos.

---

## 7. Actualizar Cuando

- Se modifiquen o creen nuevas políticas RLS en Supabase.
- Se agregue un nuevo bucket de almacenamiento.
- Se introduzca un nuevo rol o nivel de privilegios en el panel administrativo.
