import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { createClient } from '@supabase/supabase-js';

// Cargar variables de .env.local
const envLocalPath = path.resolve(process.cwd(), '.env.local');
if (fs.existsSync(envLocalPath)) {
  const envContent = fs.readFileSync(envLocalPath, 'utf8');
  for (const line of envContent.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const [key, ...values] = trimmed.split('=');
    const val = values.join('=').trim().replace(/^["']|["']$/g, '');
    if (key && !process.env[key.trim()]) {
      process.env[key.trim()] = val;
    }
  }
}

const token = process.env.SUPABASE_ACCESS_TOKEN;
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!token) {
  console.error('\n❌ Error: No se encontró SUPABASE_ACCESS_TOKEN en el entorno ni en .env.local\n');
  process.exit(1);
}

// Resolver la CLI local fijada por package-lock.json. `npx supabase` resolvía
// una versión mutable del registro y le entregaba el token de gestión.
const require = createRequire(import.meta.url);
let cliEntry;
try {
  const cliManifestPath = require.resolve('supabase/package.json');
  const cliManifest = JSON.parse(fs.readFileSync(cliManifestPath, 'utf8'));
  const binRel =
    typeof cliManifest.bin === 'string' ? cliManifest.bin : cliManifest.bin?.supabase;
  if (!binRel) {
    throw new Error('El paquete supabase no expone el binario "supabase".');
  }
  cliEntry = path.resolve(path.dirname(cliManifestPath), binRel);
  if (!fs.existsSync(cliEntry)) {
    throw new Error(`No existe el binario local: ${cliEntry}`);
  }
} catch (error) {
  console.error('\n❌ Error: la CLI local de Supabase no está instalada o no se pudo resolver.');
  console.error('   Instálala fijada: npm install --save-dev --save-exact supabase');
  console.error(`   Detalle: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}

// Entorno mínimo para el proceso hijo: no se propaga .env.local completo.
const childEnv = { SUPABASE_ACCESS_TOKEN: token };
for (const key of ['PATH', 'HOME', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA', 'SystemRoot', 'TEMP', 'TMP']) {
  if (process.env[key]) childEnv[key] = process.env[key];
}

function runSupabaseQuery(extraArgs) {
  execFileSync(process.execPath, [cliEntry, 'db', 'query', '--linked', ...extraArgs], {
    stdio: 'pipe',
    env: childEnv,
  });
}

// Lista ordenada de archivos SQL maestros
const DEFAULT_FILES = [
  'supabase/data/base/personas.sql',
  'supabase/data/base/grupos.sql',
  'supabase/data/base/sellos.sql',
  'supabase/data/base/tipo_album.sql',
  'supabase/data/base/roles.sql',
  'supabase/data/base/generos.sql',
  'supabase/data/vinilos/ingreso-lp-horoscopo.sql',
  'supabase/data/vinilos/ingreso-lp-infopesa.sql',
  'supabase/data/vinilos/ingreso-lp-sonoradio.sql',
  'supabase/data/vinilos/ingreso-singles.sql',
  'supabase/data/vinilos/ingreso-EP.sql',
  'supabase/data/cassete/ingreso-casetes.sql',
  'supabase/data/cd/ingreso-cd.sql',
  'supabase/data/canciones/ingreso-temas.sql',
];

const args = process.argv.slice(2);
const isReset = args.includes('--clean') || args.includes('--reset');
const isAppend = args.includes('--append');
const targetFile = args.find((a) => !a.startsWith('--'));

async function main() {
  console.log('\n======================================================');
  console.log('🪗 KUMBIA SOUND - Sincronizador de Archivos SQL');
  console.log('======================================================\n');

  // Guardia de idempotencia: la carga completa no debe duplicar álbumes.
  if (!isReset && !isAppend && !targetFile) {
    if (!url || !anonKey) {
      console.warn('   ⚠️  No se pudo verificar el catálogo existente (faltan URL/ANON_KEY).');
    } else {
      const supabase = createClient(url, anonKey);
      const { count, error } = await supabase
        .from('albumes')
        .select('*', { count: 'exact', head: true });

      if (error) {
        console.error(`   ❌ No se pudo verificar Álbumes: ${error.message}`);
        process.exit(1);
      }

      if ((count ?? 0) > 0) {
        console.error('\n❌ Carga completa cancelada para evitar duplicados.');
        console.error(`   La base ya contiene ${count} álbumes y los archivos de ingesta`);
        console.error('   de álbumes no usan ON CONFLICT.');
        console.error('\n   Opciones seguras:');
        console.error('   • npm run db:poblar -- --reset   (vacía y recarga desde cero)');
        console.error('   • npm run db:poblar -- --append  (carga incremental consciente)');
        console.error('   • npm run db:poblar -- <archivo.sql> (ejecuta un archivo puntual)\n');
        process.exit(1);
      }
    }
  }

  // Si se solicita --reset, reiniciar tablas para carga limpia desde 1
  if (isReset) {
    console.log('🧹 Vaciando tablas y reiniciando secuencias de ID...');
    try {
      const truncateSql = 'TRUNCATE Temas, Albumes, Grupos, Personas, Sellos_Discograficos RESTART IDENTITY CASCADE;';
      runSupabaseQuery([truncateSql]);
      console.log('   ✓ Tablas maestras reiniciadas con éxito.\n');
    } catch (err) {
      console.error('   ❌ Error al reiniciar tablas:', err.message);
      process.exit(1);
    }
  }

  const filesToExecute = targetFile ? [targetFile] : DEFAULT_FILES;

  for (const relPath of filesToExecute) {
    const fullPath = path.resolve(process.cwd(), relPath);
    if (!fs.existsSync(fullPath)) {
      console.warn(`   ⚠️  Archivo no encontrado: ${relPath}`);
      continue;
    }

    const stat = fs.statSync(fullPath);
    if (stat.size === 0) {
      console.log(`   ⏭️  Omitiendo archivo vacío: ${relPath}`);
      continue;
    }

    process.stdout.write(`   ⏳ Ejecutando: ${relPath} ... `);
    try {
      runSupabaseQuery(['-f', relPath]);
      console.log('✓ OK');
    } catch (err) {
      console.log('❌ ERROR');
      console.error('\nDetalles del error:');
      if (err.stdout) console.error(err.stdout.toString());
      if (err.stderr) console.error(err.stderr.toString());
      if (!err.stdout && !err.stderr) console.error(err.message);
      process.exit(1);
    }
  }

  // Comprobar recuento en vivo con Supabase Client
  if (url && anonKey) {
    console.log('\n------------------------------------------------------');
    console.log('📊 Recuento actual en Supabase:');
    console.log('------------------------------------------------------');
    const supabase = createClient(url, anonKey);
    const tables = [
      { name: 'Personas', table: 'personas' },
      { name: 'Grupos Musicales', table: 'grupos' },
      { name: 'Sellos Discográficos', table: 'sellos_discograficos' },
      { name: 'Álbumes / Singles / Casetes', table: 'albumes' },
      { name: 'Temas / Obras Musicales', table: 'temas' },
      { name: 'Pistas Vinculadas (Albumes_Temas)', table: 'albumes_temas' },
      { name: 'Créditos Compositores (Temas_Compositores)', table: 'temas_compositores' },
      { name: 'Grupos por Tema (Temas_Grupos)', table: 'temas_grupos' },
      { name: 'Géneros por Tema (Temas_Generos)', table: 'temas_generos' },
      { name: 'Tipos de Álbum (Formatos)', table: 'tipos_album' },
      { name: 'Géneros Musicales', table: 'generos' },
      { name: 'Roles de Músicos', table: 'roles' },
    ];

    for (const t of tables) {
      const { count } = await supabase.from(t.table).select('*', { count: 'exact', head: true });
      console.log(`   • ${t.name}: ${count ?? 0} registros`);
    }
    console.log('------------------------------------------------------');
  }

  console.log('\n✨ ¡Sincronización completada con éxito!\n');
}

main().catch((e) => {
  console.error('\n❌ Fallo general:', e);
  process.exit(1);
});
