import { cp, copyFile, mkdir, mkdtemp, rm, symlink, writeFile, access } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { tmpdir } from 'node:os';

const project = process.cwd();
try { await access(path.join(project,'.env.local')); process.loadEnvFile(path.join(project,'.env.local')); } catch {}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !key) throw new Error('GitHub Pages necesita NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Configúralas como variables del repositorio o en .env.local. Consulta DEPLOYMENT.md.');
if (key.startsWith('sb_secret_')) throw new Error('Usa una clave pública de Supabase, nunca una clave secreta.');
if (key.split('.').length === 3) {
  try { if (JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString()).role !== 'anon') throw new Error('not anon'); }
  catch { throw new Error('Usa una clave publishable o anon, nunca service_role.'); }
}
const address = new URL(url);
if (address.protocol !== 'https:' || address.username || address.password) throw new Error('La URL de Supabase debe usar HTTPS.');
const base = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/$/,'');
if (base && !/^\/[A-Za-z0-9_.-]+$/.test(base)) throw new Error('NEXT_PUBLIC_BASE_PATH debe ser /Prueba, otro nombre de repositorio, o vacío para un dominio propio.');
const stage = await mkdtemp(path.join(tmpdir(),'cerquita-pages-'));
try {
  // El servidor local no forma parte de la exportación. No se modifican app/api ni proxy.ts.
  await cp(path.join(project,'app'),path.join(stage,'app'),{recursive:true,filter:source=>source!==path.join(project,'app','api') && !source.startsWith(path.join(project,'app','api')+path.sep)});
  await Promise.all(['lib','public'].map(folder=>cp(path.join(project,folder),path.join(stage,folder),{recursive:true})));
  await Promise.all(['package.json','package-lock.json','next.config.ts','tsconfig.json','next-env.d.ts'].map(file=>copyFile(path.join(project,file),path.join(stage,file))));
  await symlink(path.join(project,'node_modules'),path.join(stage,'node_modules'),'dir');
  const code = await new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,[path.join(project,'node_modules/next/dist/bin/next'),'build','--webpack'],{cwd:stage,env:{...process.env,STATIC_EXPORT:'1',NEXT_PUBLIC_BASE_PATH:base},stdio:'inherit'});
    child.on('error',reject);child.on('exit',code=>resolve(code??1));
  });
  if(code!==0) throw new Error('No se pudo generar la versión para GitHub Pages.');
  const output=path.join(project,'out');
  await rm(output,{recursive:true,force:true});
  await cp(path.join(stage,'out'),output,{recursive:true});
  await writeFile(path.join(output,'.nojekyll'),'');
  await writeFile(path.join(output,'pages-config.json'),JSON.stringify({basePath:base}));
  console.log(`Listo: out/ contiene la web estática. Página: ${base}/ · Administrador: ${base}/admin/`);
} finally { await rm(stage,{recursive:true,force:true}); }
