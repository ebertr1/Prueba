import { mkdtemp, readdir, rm, readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
const versions=(await readdir('/usr/lib/postgresql')).sort((a,b)=>Number(b)-Number(a));
const bin=path.join('/usr/lib/postgresql',versions[0],'bin');
const directory=await mkdtemp(path.join(tmpdir(),'cerquita-db-'));
const port=55493;
const run=(name,args)=>execFileSync(path.join(bin,name),args,{encoding:'utf8',stdio:['ignore','pipe','pipe']});
let running=false;
try {
  run('initdb',['-D',directory,'--auth=trust','--no-locale','--encoding=UTF8','--username=postgres']);
  run('pg_ctl',['-D',directory,'-l',path.join(directory,'server.log'),'-o',`-h 127.0.0.1 -p ${port} -k ${directory}`,'-w','start']);
  running=true;
  for(const file of ['test-fixture.sql','setup.sql','test-access.sql']) {
    const result=run('psql',['-h','127.0.0.1','-p',String(port),'-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-f',path.resolve('supabase',file)]);
    if(file==='test-access.sql')console.log(result);
  }
} catch(error) {
  console.error(error.stderr?.toString()||error.message);
  try {console.error((await readFile(path.join(directory,'server.log'),'utf8')).slice(-2500));}catch{}
  process.exitCode=1;
} finally {
  if(running)run('pg_ctl',['-D',directory,'-m','fast','-w','stop']);
  await rm(directory,{recursive:true,force:true});
}
