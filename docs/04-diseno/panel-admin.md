# 04 · Especificación de Estructura y Arquitectura del Panel Admin

> **Propósito:** Describir la arquitectura técnica, jerarquía de pantallas, módulos de gestión, espacios de escritura editorial, pipeline de imágenes WebP y controles de acceso del panel de administración (`/admin`) de Kumbia Sound.
> **Responde a:**
> - ¿Cómo está estructurado y ordenado el panel de administración?
> - ¿Qué módulos, pestañas y componentes lo integran?
> - ¿Cómo se organizan los espacios de escritura editorial (Informes, Historias de agrupaciones, Notas, Radar, Legajo)?
> - ¿Cómo funciona el editor reutilizable `EditorPericial` y sus validaciones periciales?
> - ¿Cómo se autentican los administradores y qué permisos tienen?
> - ¿Cómo funciona la subida y optimización de carátulas fotográficas?
> **Fuente principal de:** Estructura de vistas administrativas, formularios de catalogación, pipeline de medios, redacción editorial y configuración del CMS.
> **No contiene (ver):**
> - Vistas públicas y expedientes de usuario → [pantallas.md](./pantallas.md)
> - Políticas RLS de base de datos → [seguridad-y-datos.md](../06-calidad/seguridad-y-datos.md)
> - Caso de uso detallado → [flujos-de-usuario.md](../02-requisitos/flujos-de-usuario.md)
> **Estado:** VIGENTE · **Última revisión:** 2026-11-22

---

## 1. Mapa de Navegación del Panel Administrativo

El panel está completamente aislado del frontend público (no existen enlaces públicos en el menú, cintillo ni pie de página) y se accede únicamente mediante URL directa protegida:

```mermaid
flowchart TD
    Login["/admin/login\n(Inicio de Sesión Supabase Auth)"]
    Admin["/admin\n(Consola Central & 4 Pestañas Canónicas)"]
    GrupoDetail["/admin/grupo/[id]\n(Ficha de Agrupación:\nDiscografía · Historia · Etapas)"]
    PersonaDetail["/admin/persona/[id]\n(Ficha Pericial de Músico:\nDatos · Retrato · Informe · Participación · Vista Previa)"]

    Login -->|"Autenticación Exitosa (ADMIN_EMAIL)"| Admin
    Admin -->|"Editar Agrupación"| GrupoDetail
    Admin -->|"Editar Músico"| PersonaDetail
    GrupoDetail -->|"← Volver al Panel"| Admin
    PersonaDetail -->|"← Volver al Panel"| Admin
```

---

## 2. Seguridad y Reglas de Acceso

1. **Rutas Protegidas:** `/admin`, `/admin/grupo/[id]` y `/admin/persona/[id]`.
2. **Mecanismo de Guardia (`src/lib/auth/admin.ts`):**
   - `requireAdmin()` ejecuta en el servidor `supabase.auth.getUser()`.
   - Si no existe sesión activa o el correo no coincide con `ADMIN_EMAIL`, redirige inmediatamente a `/admin/login`.
   - Las tres rutas administrativas consumen la misma guardia para evitar divergencias.
3. **Manejo de Sesión:** Cookies seguras HttpOnly gestionadas a través del paquete `@supabase/ssr`.
4. **Persistencia editorial:** Radar y Legajo escriben en `radar_hallazgos` y `legajo_bloques`. Las tablas ya están aplicadas; si una escritura falla, la UI muestra el error real y no simula un guardado. Estado verificado: [../07-gestion/estado-actual.md](../07-gestion/estado-actual.md).
5. **Recuperación de contraseña:** `/admin/login` enlaza a `/admin/forgot-password`. El enlace enviado por Supabase redirige a `/admin/reset-password`, que intercambia el código/token, permite definir una nueva contraseña y cierra la sesión de recuperación. El flujo no crea usuarios nuevos.
6. **Formularios accesibles:** login, recuperación y nueva contraseña usan etiquetas asociadas, `autocomplete` correcto, validación nativa con `:user-invalid`, `aria-invalid`/`aria-describedby` sincronizados, anuncio de errores por `aria-live` y toggle de contraseña con `aria-pressed`.
4. **Protección RLS contra Filtraciones:**
   - Para tablas editoriales con estados de borrador (`informes_personas`, `grupo_historias`, `grupo_etapas`, `radar_hallazgos`, `articulos`), las consultas anónimas del público filtran estrictamente `(estado = 'publicado' AND (publish_at IS NULL OR publish_at <= now()))`. Los borradores y publicaciones programadas son invisibles para visitantes no autenticados.

---

## 3. Sistema Visual Unificado (Neo-Brutalismo Cartulina)

Todo el panel administrativo (`/admin`, `/admin/login`, `/admin/grupo/[id]`, `/admin/persona/[id]`) opera bajo el sistema visual **Neo-Brutalista Patrimonial**, eliminando completamente el *dark glassmorphism* heredado para garantizar máxima legibilidad y coherencia con la identidad del proyecto:

1. **Lienzo y Fondos:** Fondo base en cartulina manila `#EDE0D0`, cabeceras en `#FAF8F5` y tarjetas de contenido en blanco puro `bg-white`.
2. **Contraste y Bordes:** Tinta negra fonográfica `#1F1305` con bordes estructurales `border-2 border-[#1F1305]` y sombras proyectadas duras `shadow-[4px_4px_0px_#1F1305]`.
3. **Tipografía:** Encabezados y títulos en `font-cooper` (Cooper Black vintage), cuerpos de texto, tablas, badges y métricas en `font-mono` de alta legibilidad.
4. **Paleta Semántica Funcional:**
   - Rojo Picantería (`#E80000`): Acciones prioritarias, alertas de error, botones críticos.
   - Amarillo Galleta (`#F8C800`): Badges de catálogo, estados destacados y botones de acción secundaria.
   - Verde Selva / Vinilo (`#10B981`): Confirmaciones de autenticación, sellos periciales aprobados y progreso completado.
   - Naranja Amazónico (`#F1730C`): Formatos especiales (45 RPM, splits) e insignias.

---

## 4. Arquitectura de Pantallas y Componentes

### 3.1 Consola Central (`/admin`)
Coordinada por `AdminTabsContainer` con **4 pestañas canónicas**:

```text
+---------------------------------------------------------------------------------------------------------+
| [ 01 · RESUMEN ]   |   [ 02 · ARCHIVO ]   |   [ 03 · REDACCIÓN ]   |   [ 04 · PORTADA ]             |
+---------------------------------------------------------------------------------------------------------+
```

#### Pestaña 1 · RESUMEN (`AdminDashboardResumen`)
Panel integral de salud del archivo histórico que combina dos dimensiones:
- **Custodia Fotográfica:** Cobertura de imágenes en Álbumes, Grupos, Personas y Sellos.
- **Redacción Editorial:**
  - Informes publicados vs en borrador vs personas sin informe redactado.
  - Agrupaciones con historia redactada vs total de orquestas.
  - Notas de investigación publicadas vs borradores.
  - Estado del Radar del mes en curso (cubierto o pendiente).

#### Pestaña 2 · ARCHIVO (`AdminMediaManager`)
Gestor fonográfico estructurado con sub-pestañas:
- **Álbumes:** Búsqueda, filtros de formato (LP, 45 RPM, Casete, EP, CD) y completitud de carátulas (Cara A, Cara B, Galleta).
- **Grupos:** Listado de orquestas con desglose de lanzamientos y enlace a `/admin/grupo/[id]`.
- **Personas:** Directorio de músicos y compositores con uploader de retrato y enlace directo a `/admin/persona/[id]`.
- **Sellos:** Catálogo de casas discográficas históricas (Infopesa, Discos Horóscopo, Sono Radio, etc.) para logotipos.

#### Pestaña 3 · REDACCIÓN (`AdminMesaRedaccion`)
Centro editorial integral con vista de entrada unificada y navegación secundaria en 6 sub-módulos:
1. **Mesa de Redacción:** Bandeja consolidada con filtros cruzados por tipo (`informe`, `agrupacion`, `nota`) y estado (`publicado`, `borrador`), además de buscador en tiempo real.
2. **Informes Músicos:** Directorio pericial para redactar informes biográficos de pioneros con enlaces a `/admin/persona/[id]`.
3. **Historias Agrupaciones:** Fichas históricas de orquestas y líneas de tiempo.
4. **Notas (Blog):** Editor de crónicas con cálculo automático de lectura por número de palabras y categorías temáticas canónicas (*Crónica de Época*, *Sellos Discográficos*, *Prensajes y Matrices*, *Metodología Pericial*).
5. **Radar Mensual:** Gestor del hallazgo fonográfico mensual con la estructura canónica de 4 puntos (*Qué es*, *Por qué importa*, *Escúchalo*, *Explóralo*).
6. **Legajo Institucional:** Editor de los 5 bloques normativos del archivo (*Acta Fundacional*, *Equipo de Peritaje*, *Normas de Catalogación*, *Solicitud de Rectificación*, *Contacto y Canales*).

#### Pestaña 4 · PORTADA (`AdminHomeConfig`)
Configuración visual en tiempo real de la portada pública: cintillo superior, textos del Hero monumental, llamada a la acción (CTA) y selección de álbumes destacados.

---

### 3.2 Ficha Pericial de Músico (`/admin/persona/[id]`)
Implementada en [`src/app/admin/persona/[id]/page.tsx`](../../src/app/admin/persona/[id]/page.tsx) y coordinada por `AdminPersonDetail` en **5 pestañas canónicas**:

1. **1. Datos Biográficos:** Nombre completo, apodo o seudónimo oficial, fecha/época de nacimiento y lugar de origen. Persiste en `personas`.
2. **2. Retrato Oficial:** Pipeline `ImageUploader` WebP (calidad 85%, <100KB) con custodia fotográfica patrimonial.
3. **3. Informe Pericial:** Integración del componente `EditorPericial` con selector de sello de verificación documental (`[FUENTE PRIMARIA]`, `[FUENTE SECUNDARIA]`, `[SIN VERIFICAR]`), panel de fuentes estructuradas y guardado en `informes_personas`.
4. **4. Participación Fonográfica (Solo Lectura):** Desglose automático generado desde la base de datos:
   - Agrupaciones integradas con instrumentos, roles y períodos.
   - Grabaciones de sesión de pistas matrices de época.
   - Obras compuestas catalogadas con crédito en galleta.
5. **5. Vista Previa Fiel:** Renderizado en vivo con `InformeDetailView`, garantizando que lo redactado sea idéntico a lo que observa el visitante en `/informes/[id]`.

---

### 3.3 Expediente de Agrupación (`/admin/grupo/[id]`)
Implementada en [`src/app/admin/grupo/[id]/page.tsx`](../../src/app/admin/grupo/[id]/page.tsx) y `AdminGroupDetail` con **3 pestañas de trabajo**:

1. **01 · Discografía y Fotos:** Catálogo completo de lanzamientos de la agrupación (LPs, singles de 45 RPM, casetes, EPs, CDs) con subida diferenciada de Portada (Cara A), Contraportada (Cara B) y Galleta central, además de visor interactivo deslizable `AlbumCoverSlider`.
2. **02 · Historia y Relato:** Espacio de redacción pericial utilizando `EditorPericial` para documentar la historia general de la orquesta, respaldada por fuentes y publicada en `grupo_historias`.
3. **03 · Etapas y Línea de Tiempo:** Gestor interactivo de etapas cronológicas estructuradas:
   - Orden cronológico secuencial.
   - Fechas de inicio y fin (ej. 1968–1974).
   - Título canónico de la etapa.
   - Director musical (selector vinculado a personas registradas en la base de datos).
   - Vocalista principal (selector vinculado a personas registradas en la base de datos).
   - Estilo o subgénero musical.
   - Reseña narrativa en Markdown.
   - Persistencia directa en `grupo_etapas`.

---

## 4. El Editor Pericial Reutilizable (`EditorPericial`)

Componente central de redacción ubicado en [`src/features/admin/components/editor-pericial.tsx`](../../src/features/admin/components/editor-pericial.tsx):

* **Barra de Formato Markdown:** Encabezados H2/H3, negrita, cursiva, tachado, citas de época (`>`), listas desordenadas y ordenadas, tablas ortogonales y enlaces canónicos.
* **Métricas en Vivo:** Conteo dinámico de palabras y cálculo automático del tiempo estimado de lectura ($1\text{ min} \approx 200\text{ palabras}$).
* **Selector y Validación del Sello:**
  - `[FUENTE PRIMARIA]` (Verde): Galletas originales, matrices sonoras, registros notariales. Requiere al menos una fuente primaria registrada para evitar falsos positivos.
  - `[FUENTE SECUNDARIA]` (Ámbar): Discografías secundarias, prensa de época, testimonios orales.
  - `[SIN VERIFICAR]` (Gris): Registro documental preliminar pendiente de cotejo pericial.
* **Gestor de Fuentes Estructuradas:** Lista editable de fuentes con tipo (primaria/secundaria), referencia y enlace externo.
* **Autoguardado Local:** Copia de seguridad en `localStorage` ante desconexiones o cierres accidentales.
* **Vista Previa Fiel Dividida:** Panel de escritura a la izquierda y previsualización pública a la derecha (en móviles conmutable por pestañas).

---

## 5. Pipeline de Procesamiento de Imágenes WebP (`ImageUploader`)

Por directiva de rendimiento (`DEC-004` y `RF-009`), la subida de imágenes en el panel admin no satura el servidor de Next.js:

```mermaid
sequenceDiagram
    actor Admin as Administrador
    participant Uploader as ImageUploader (Browser)
    participant Canvas as Canvas API (Browser)
    participant Storage as Supabase Storage (Bucket 'media')
    participant DB as PostgreSQL (public.albumes / grupos / personas)

    Admin->>Uploader: Selecciona imagen local (JPG/PNG de 5-15 MB)
    Uploader->>Canvas: Dibuja imagen en canvas off-screen
    Canvas->>Canvas: Redimensiona proporcionalmente (máx 1200x1200px)
    Canvas->>Uploader: Exporta Blob en formato image/webp (calidad 0.85)
    Uploader->>Storage: Carga directa al bucket 'media' con token auth
    Storage-->>Uploader: Retorna URL pública CDN del archivo WebP (~100-250 KB)
    Uploader->>DB: Actualiza columna url_portada / url_foto en la tabla
    Uploader-->>Admin: Muestra notificación de guardado y recarga estado
```

---

## 6. Índice de Archivos Fuente del Panel Admin

| Archivo | Ruta | Responsabilidad |
| :--- | :--- | :--- |
| **Shell & Layout** | [`src/app/admin/layout.tsx`](../../src/app/admin/layout.tsx) | Envoltura de páginas administrativas. |
| **Consola Principal** | [`src/app/admin/page.tsx`](../../src/app/admin/page.tsx) | Verificación de auth, carga paralela de catálogo, blog y configuración home. |
| **Login** | [`src/app/admin/login/page.tsx`](../../src/app/admin/login/page.tsx) | Formulario de autenticación con Supabase Auth. |
| **Ficha de Músico** | [`src/app/admin/persona/[id]/page.tsx`](../../src/app/admin/persona/[id]/page.tsx) | Vista pericial de 5 pestañas para redacción de informes y retratos. |
| **Detalle de Grupo** | [`src/app/admin/grupo/[id]/page.tsx`](../../src/app/admin/grupo/[id]/page.tsx) | Vista de 3 pestañas para discografía, historia y etapas cronológicas. |
| **Contenedor Tabs** | [`src/features/admin/components/admin-tabs-container.tsx`](../../src/features/admin/components/admin-tabs-container.tsx) | Selector canónico de las 4 pestañas: Resumen, Archivo, Redacción y Portada. |
| **Dashboard Resumen** | [`src/features/admin/components/admin-dashboard-resumen.tsx`](../../src/features/admin/components/admin-dashboard-resumen.tsx) | Métricas de custodia fotográfica y KPIs de redacción editorial. |
| **Mesa de Redacción** | [`src/features/admin/components/admin-mesa-redaccion.tsx`](../../src/features/admin/components/admin-mesa-redaccion.tsx) | Bandeja única de textos, Informes, Agrupaciones, Notas, Radar y Legajo. |
| **Editor Pericial** | [`src/features/admin/components/editor-pericial.tsx`](../../src/features/admin/components/editor-pericial.tsx) | Editor Markdown reutilizable con sellos periciales, fuentes y autoguardado. |
| **Detalle Persona** | [`src/features/admin/components/admin-person-detail.tsx`](../../src/features/admin/components/admin-person-detail.tsx) | Ficha de 5 pestañas: Datos, Retrato WebP, Informe, Participación y Vista Previa. |
| **Detalle Grupo** | [`src/features/admin/components/admin-group-detail.tsx`](../../src/features/admin/components/admin-group-detail.tsx) | Ficha de 3 pestañas: Discografía & Fotos, Historia Editorial y Etapas. |
| **Gestor de Medios** | [`src/features/admin/components/admin-media-manager.tsx`](../../src/features/admin/components/admin-media-manager.tsx) | Filtros y asignación de imágenes a álbumes, grupos, personas y sellos. |
| **Gestor de Blog** | [`src/features/admin/components/admin-blog-manager.tsx`](../../src/features/admin/components/admin-blog-manager.tsx) | CRUD de artículos de investigación con lectura automática por palabras. |
| **Configurador Home** | [`src/features/admin/components/admin-home-config.tsx`](../../src/features/admin/components/admin-home-config.tsx) | Editor de textos, hero y destacados de la portada. |
| **Uploader WebP** | [`src/features/storage/components/image-uploader.tsx`](../../src/features/storage/components/image-uploader.tsx) | Pipeline Canvas API para compresión WebP en cliente. |
| **Migración SQL** | [`supabase/migrations/20261031120000_modulo_redaccion_editorial.sql`](../../supabase/migrations/20261031120000_modulo_redaccion_editorial.sql) | Esquema DDL para tablas editoriales (`informes_personas`, `grupo_historias`, etc.) y RLS. |
