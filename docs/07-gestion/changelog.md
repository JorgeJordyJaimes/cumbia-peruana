# 07 · Registro Histórico de Cambios (Changelog)

> **Propósito:** Registrar cronológicamente todas las modificaciones, nuevas funcionalidades, optimizaciones y migraciones implementadas en el sistema Kumbia Sound.
> **Responde a:**
> - ¿Qué cambios se introdujeron en cada versión o fecha de desarrollo?
> - ¿Qué decisiones arquitectónicas (`DEC-NNN`) o requisitos (`RF-NNN`) motivaron cada cambio?
> - ¿Cuándo se realizaron las optimizaciones de rendimiento y migraciones de esquema?
> **Fuente principal de:** Bitácora histórica de lanzamientos y evolución del código.
> **No contiene (ver):**
> - Planes a futuro y tareas pendientes → [roadmap.md](./roadmap.md)
> - Registro de deudas y defectos abiertos → [problemas-conocidos.md](./problemas-conocidos.md)
> **Depende de:**
> - [decisiones.md](../03-arquitectura/decisiones.md)
> - [requisitos.md](../02-requisitos/requisitos.md)
> **Entregar a otra IA para:** Generar notas de release, auditar cuándo se introdujo una regresión o revisar la evolución histórica del software.
> **Estado:** VIGENTE · **Última revisión:** 2026-11-22 · **Describe la versión:** 2026-11-22

---

## [1.6.0] - 2026-11-28 (Remediación de seguridad de la auditoría)

### Corregido
- `personas.biografia` solo se sincroniza cuando el informe pericial está `publicado`; un borrador ya no se filtra a `/informes`, `/informes/[id]` ni al RPC genealógico anónimo.
- `scripts/poblar-db.mjs` usa la CLI local `supabase` fijada por `package-lock.json`, con `execFileSync` y un entorno mínimo; se elimina `npx` y la propagación de todo `.env.local` al proceso hijo.
- El bucket `media` deja de permitir el listado anónimo de objetos; la lectura pública por URL sigue activa para las imágenes publicadas.
- `/auth/confirm` valida `next` comparando el origen resuelto, no el prefijo de la cadena.
- `isSafeHref` y el render de fuentes de informes rechazan `//host` y `/\host`.

### Seguridad
- Next.js actualizado a `16.4.6` para corregir el RCE crítico de `next/og` ImageResponse y los avisos asociados.

### Migraciones
- `20261128000000_media_bucket_no_public_listing.sql`.

---

## [1.5.1] - 2026-11-28 (Formularios de autenticación accesibles)

### Añadido
- Validación nativa con `:user-invalid` en login, recuperación y nueva contraseña.
- Sincronización de `aria-invalid` y `aria-describedby` mediante `useNativeValidation`.
- Región `aria-live="polite"` para anunciar errores de campo.
- Toggle accesible de mostrar/ocultar contraseña con `aria-pressed`.
- Hints de contraseña, indicador de campos obligatorios y mensajes de error visibles.
- `autocomplete="username"` para el correo de login y `current-password`/`new-password` según el flujo.
- Áreas táctiles de 48 px en inputs, botones de envío y toggles.

### Cambiado
- Los formularios usan etiquetas asociadas con `htmlFor`/`id` y `name` estable.
- Los errores de Supabase se anuncian con `role="alert"`; los éxitos con `role="status"`.
- Los campos aplican `spellCheck={false}`, `autoCapitalize="none"` y `autoCorrect="off"` donde corresponde.

### Modern Web Guidance
- Guías aplicadas: `forms`, `validate-input-after-interaction`, `accessible-error-announcement`, `autofill-sign-in-form` y `required-field-feedback`.

---

## [1.5.0] - 2026-11-28 (Modern Web Guidance global)

### Añadido
- Skill global **`modern-web-guidance`** instalada a nivel de usuario en `~/.agents/skills/modern-web-guidance`.
- Enlace a los agentes detectados: AiderDesk, Antigravity, AstrBot, Autohand Code CLI, Augment, IBM Bob, Claude Code, OpenClaw, Gemini CLI, GitHub Copilot y OpenCode.
- Documentación de instalación obligatoria en `AGENTS.md`, `instalacion-y-entorno.md` y `catalogo-skills.md`.

### Cambiado
- `scripts/instalar-skills-globales.ps1` ahora instala también Modern Web Guidance para todos los agentes.
- `docs/07-gestion/catalogo-skills.md` distingue entre skills versionadas del repositorio y skills globales de la máquina.

### Nota
- `modern-web-guidance` no se registra en `skills-lock.json` porque es una dependencia global, no una skill del proyecto.

---

## [1.4.1] - 2026-11-22 (Dominio canónico configurable)

### Añadido
- `NEXT_PUBLIC_SITE_URL` para centralizar la URL canónica del sitio.
- `SITE_URL` en `src/lib/site.ts`, usado por `metadataBase` y JSON-LD.

### Cambiado
- Supabase `site_url` actualizado a `https://kumbiasound.vercel.app`.
- Redirect URLs ampliadas con `kumbiasound.vercel.app`, `kumbiasound.com` y `www.kumbiasound.com`.

### Nota
- El dominio definitivo `kumbiasound.com` puede activarse cambiando `NEXT_PUBLIC_SITE_URL` y manteniendo la lista de redirects.

---

## [1.4.0] - 2026-11-22 (Recuperación de contraseña administrativa)

### Añadido
- Enlace **“¿Olvidaste tu contraseña?”** en `/admin/login`.
- Página `/admin/forgot-password` para solicitar el correo de recuperación.
- Página `/admin/reset-password` para definir una nueva contraseña.
- Ruta `/auth/confirm` para verificar `token_hash` de recuperación con `verifyOtp`.
- Componente compartido `AdminAuthShell` para unificar login, solicitud y reset.
- Redirect URLs de Supabase: localhost, `kumbiasound.pe`, `www.kumbiasound.pe` y previews de Vercel.

### Cambiado
- El flujo soporta enlaces con `code` (PKCE), `access_token`/`refresh_token` (implícito) y `token_hash`.
- Tras actualizar la contraseña se cierra la sesión de recuperación y se invita a iniciar sesión de nuevo.
- Los enlaces inválidos o expirados muestran un estado explícito y permiten solicitar otro.

### Seguridad
- El flujo no reactiva signups ni crea usuarios.
- `disable_signup` permanece en `true`.

---

## [1.3.2] - 2026-11-22 (Registro público desactivado)

### Cambiado
- `disable_signup` establecido en `true` en Supabase Auth.
- Verificado que `external_email_enabled` sigue en `true` y que las cuentas existentes pueden iniciar sesión.
- RLS y políticas de borradores verificadas en la instancia remota.

### Seguridad
- La brecha de escritura por registro público queda cerrada en dos capas: RLS con `public.is_admin()` y registro público desactivado.

---

## [1.3.1] - 2026-11-22 (Migraciones aplicadas en Supabase y RLS verificada)

### Añadido
- Migración `20261122000002_admin_read_policies.sql`: los borradores editoriales solo son visibles para `public.is_admin()`.
- Verificación en instancia remota de las cinco tablas editoriales y de las 14 políticas de administrador.

### Cambiado
- Migraciones `20261031120000`, `20261122000000` y `20261122000001` aplicadas en Supabase.
- `public.is_admin()` disponible para `anon` y `authenticated`; para visitantes devuelve `false`, lo que permite evaluar las políticas de lectura sin abrir escritura.
- El registro público de Auth sigue habilitado; se requiere un token con `project_admin_write` o desactivarlo en el dashboard.

### Corregido
- Las lecturas públicas de `articulos`, `radar_hallazgos`, `informes_personas` y `grupo_historias` volvieron a funcionar tras ajustar los permisos de `is_admin()`.
- Los 76 créditos de voz con `credito_como` no nulo quedaron normalizados a `NULL` y el trigger impide futuros alias.

---

## [1.3.0] - 2026-11-22 (Endurecimiento de seguridad, servicios compartidos y limpieza de mocks)

### Añadido
- **Servicio único de catálogo** `src/features/albumes/services/catalog.server.ts`: centraliza consultas, mapeo de álbumes, `tracksMap` y conteo de géneros para `/` y `/vinilos`.
- **Servicios de lectura editorial** para blog, informes, radar y legajo, con degradación explícita si una tabla no está disponible.
- **Guardia única `requireAdmin()`** en `src/lib/auth/admin.ts`, usada por `/admin`, `/admin/grupo/[id]` y `/admin/persona/[id]`.
- **Migración `20261122000000_admin_rls_hardening.sql`:** función `public.is_admin()` y RLS restringida al administrador real en catálogo, CMS y Storage.
- **Migración `20261122000001_domain_constraints_and_voice_normalization.sql`:** CHECK de Lados A/B en splits, CHECK Camelot, rangos de BPM/duración, normalización de voz y trigger de `credito_como`.
- **Documento [estado-actual.md](estado-actual.md):** instantánea única de métricas reales y estado del esquema.

### Cambiado
- La portada lee las crónicas reales de `articulos` y el buscador `⌘K` consulta el catálogo real (álbumes, temas, personas y artículos), sin dataset mock.
- `/radar` y `/legajo` leen de `radar_hallazgos` y `legajo_bloques`; los editores de Radar y Legajo del admin ahora persisten y reportan errores reales.
- `/informes/[id]` muestra el informe editorial publicado de `informes_personas` y usa su sello de verificación.
- `match-bpm` ya no cae a datos mock si no hay pistas.
- Los botones públicos de `PANEL [SYS]` y `[PANEL ADMIN]` abren `/admin` en una pestaña nueva.
- El placeholder del correo administrativo es genérico (`correo@ejemplo.com`).
- La ingesta completa se detiene si ya existen álbumes, salvo `--reset` o `--append`.
- La documentación referencia el bucket real `media` y la invariante de audio `INV-011`.

### Corregido
- Errores de ESLint de React 19 (`set-state-in-effect`), `any` explícito y comentarios JSX.
- Dependencias de hooks y advertencias de imports sin uso.
- Tipos de `radar_hallazgos` y `legajo_bloques` alineados con el DDL real.

---

## [1.2.0] - 2026-10-31 (Rediseño del Panel Admin · Módulo de Redacción Editorial y Editor Pericial)

### Añadido
- **Nueva estructura de navegación en 4 pestañas canónicas** en el panel `/admin`: `01 · RESUMEN`, `02 · ARCHIVO`, `03 · REDACCIÓN` y `04 · PORTADA`.
- **Nuevo Dashboard RESUMEN (`AdminDashboardResumen`):** KPIs cruzados de custodia fotográfica de medios y de salud de redacción editorial (informes publicados/borradores, agrupaciones con historia, notas de investigación y estado del Radar mensual).
- **Nuevo Centro de Redacción (`AdminMesaRedaccion`):** Mesa de redacción unificada con filtros cruzados por tipo y estado, más 5 sub-vistas operativas (Informes, Agrupaciones, Notas, Radar y Legajo).
- **Editor Pericial Reutilizable (`EditorPericial`):** Barra Markdown, vista previa fiel dividida en vivo, cálculo dinámico de tiempo de lectura por conteo de palabras, panel de fuentes estructuradas (primarias/secundarias), selector con validación de sello pericial (`[FUENTE PRIMARIA]`, `[FUENTE SECUNDARIA]`, `[SIN VERIFICAR]`) y autoguardado en `localStorage`.
- **Nueva ruta `/admin/persona/[id]` (`AdminPersonDetail`):** Ficha pericial de músico con 5 pestañas: Datos biográficos, Retrato WebP, Informe pericial, Participación fonográfica (solo lectura) y Vista previa fiel con `InformeDetailView`.
- **Ampliación de `/admin/grupo/[id]` (`AdminGroupDetail`):** 3 pestañas especializadas que añaden Historia general y Etapas cronológicas estructuradas (orden, fechas, título, directores y vocalistas referenciando personas en BD, y reseñas narrativas).
- **Migración SQL DDL (`supabase/migrations/20261031120000_modulo_redaccion_editorial.sql`):** Creación de tablas editoriales (`informes_personas`, `grupo_historias`, `grupo_etapas`, `radar_hallazgos`, `legajo_bloques`, extensiones en `articulos`) y políticas RLS con filtrado `estado = 'publicado'` y `publish_at <= now()`.
- **Mejoras al gestor de Notas (`AdminBlogManager`):** Categorías canónicas editoriales y cálculo automático de minutos de lectura.

### Cambiado
- Actualización de [`panel-admin.md`](../04-diseno/panel-admin.md) con la arquitectura completa de 4 pestañas y flujos editoriales.

---

## [1.1.0] - 2026-10-31 (Reorganización Canónica de 7 Secciones & Informes Periciales)

### Añadido
- Nueva ruta y módulo **EXP. 03: Informes Periciales** (`/informes` y `/informes/[id]`) con catálogo biográfico pericial, códigos `INF-NNNN`, sellos de verificación (`[FUENTE PRIMARIA]`, `[FUENTE SECUNDARIA]`, `[SIN VERIFICAR]`) y tablas automáticas de agrupaciones, grabaciones de sesión y composiciones.
- Nueva ruta y módulo **LEGAJO** (`/legajo`) con Acta Fundacional, Equipo de Peritaje, Normas de Catalogación, Solicitud de Rectificación y Canales Oficiales.
- Redirección automática HTTP permanente desde `/nosotros` hacia `/legajo`.
- Rediseño de **EXP. 02: Genealogía** (`/genealogia`) estructurado en 3 carpetas archivadoras: Agrupaciones con etapas históricas (`AGR-001`), Árbol recursivo de versiones (`VER-000`) y Grafo relacional de sesionistas (`SES-000`).
- Nueva vitrina curatorial de 4 puntos y archivo histórico en **EXP. 05: Radar** (`/radar`).
- Formalización de la Planilla de Mezcla sin reproducción de audio en **EXP. 04: Match BPM** (`/match-bpm`).
- Rediseño de la cabecera en **dos niveles editoriales** (`BrutalistNavbar`) para garantizar contención geométrica y eliminar el desbordamiento horizontal en todas las resoluciones.

### Cambiado
- Actualización integral de [`pantallas.md`](../04-diseno/pantallas.md) reflejando el nuevo mapa canónico de navegación de 7 expedientes.
- Aislamiento completo del panel `/admin` eliminando accesos públicos en Home, TopBar y Footer.

---

## [1.0.0] - 2026-10-31 (Adopción de Sistema Documental Canónico)

### Añadido
- Implementación integral del sistema documental estándar v1.0 en `docs/` con carpetas normalizadas (`01-proyecto`, `02-requisitos`, `03-arquitectura`, `04-diseno`, `05-entorno-y-operacion`, `06-calidad`, `07-gestion`).
- Redacción de [`glosario.md`](../01-proyecto/glosario.md) con definiciones canónicas fonográficas, musicológicas y acústicas.
- Redacción de [`dominio.md`](../01-proyecto/dominio.md) formalizando invariantes `INV-001` a `INV-010`.
- Especificación formal de requisitos `RF-001` a `RF-010`, `RNF-001` a `RNF-006` y `RN-001` a `RN-004` en [`requisitos.md`](../02-requisitos/requisitos.md).
- Documentación de casos de uso `UC-001` a `UC-004` en [`flujos-de-usuario.md`](../02-requisitos/flujos-de-usuario.md).
- Creación de [`AGENTS.md`](../../AGENTS.md) en la raíz como fuente de verdad operacional para asistentes de IA.

### Cambiado
- Consolidación de decisiones arquitectónicas previas (`ADR-001` a `ADR-005`) en [`decisiones.md`](../03-arquitectura/decisiones.md) (`DEC-001` a `DEC-007`).
- Migración y depuración de directorios desestructurados antiguos (`docs/01-gobernanza...`, `docs/02-arquitectura...`, etc.).

---

## [0.5.0] - 2026-10-19 (Sincronización de Títulos de Singles 45 RPM)

### Añadido
- Procedimiento y trigger PostgreSQL `fn_sync_single_title` en migración `20261019_sync_single_titles.sql` para forzar que los títulos de singles de 45 RPM (`id_tipo_album = 1`) se sincronicen como `"<Lado A> / <Lado B>"`.

### Corregido
- Discrepancias de nombres en catálogos de sencillos de Infopesa y Sono Radio.

---

## [0.4.0] - 2026-10-15 (Normalización Camelot y Crédito en Galleta)

### Cambiado
- Eliminación formal de la columna redundante `musical_key` de la tabla `Temas` (`20261015000000_drop_musical_key.sql`), estandarizando exclusivamente sobre `camelot_code` (`INV-004`).
- Adición de la columna `credito_galleta` en la tabla `Albumes_Temas` (`20261015010000_add_credito_galleta_to_albumes_temas.sql`) para registrar variaciones literales impresas en vinilo.

---

## [0.3.0] - 2026-10-13 (Optimización de Rendimiento Frontend)

### Añadido
- Adopción de directrices Vercel React Best Practices ([DEC-005](../03-arquitectura/decisiones.md#dec-005)):
  - Paralelización de consultas independientes en Server Components mediante `Promise.all`.
  - Deduplicación de peticiones por solicitud HTTP con `React.cache()`.
  - Carga diferida (`next/dynamic`) de modales interactivos para reducir el bundle JS inicial en 45 KB.

---

## [0.2.0] - 2026-10-07 (Modelo Fonográfico Avanzado y Pipeline WebP)

### Añadido
- Creación de la tabla `Mosaicos_Temas` ([DEC-002](../03-arquitectura/decisiones.md#dec-002)) para catalogación granular de popurrís en vinilo.
- Procedimientos almacenados en PostgreSQL: `get_arbol_genealogico` y `get_genealogia_versiones` con recursión CTE ([DEC-003](../03-arquitectura/decisiones.md#dec-003)).
- Restricción DDL `chk_albumes_temas_lados_ab` forzando exclusivamente Lados A y B ([DEC-001](../03-arquitectura/decisiones.md#dec-001)).
- Componente `ImageUploader` con conversión en cliente a WebP mediante HTML5 Canvas API ([DEC-004](../03-arquitectura/decisiones.md#dec-004)).

---

## [0.1.0] - 2026-09-20 (Arquitectura Inicial)

### Añadido
- Esquema relacional inicial en PostgreSQL (migración `20260920000000_initial_schema.sql`).
- Interfaz gráfica neo-brutalista en Next.js App Router con Tailwind CSS.
- Integración con Supabase PostgREST y Storage.
