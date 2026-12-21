import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
const root=path.resolve('out');
const {basePath}=JSON.parse(await readFile(path.join(root,'pages-config.json'),'utf8'));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json','.txt':'text/plain; charset=utf-8','.png':'image/png','.woff2':'font/woff2'};
createServer(async(req,res)=>{
  try {
    const requested=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if(basePath && requested!==basePath && !requested.startsWith(basePath+'/')) {res.writeHead(404);res.end('No disponible');return;}
    const relative=requested.slice(basePath.length)||'/';
    let file=path.resolve(root,'.'+relative);
    if(file!==root && !file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
    if((await stat(file)).isDirectory())file=path.join(file,'index.html');
    const content=await readFile(file);
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(content);
  } catch {res.writeHead(404);res.end('No disponible');}
}).listen(4173,'127.0.0.1',()=>console.log(`Vista previa: http://localhost:4173${basePath}/ · Admin: http://localhost:4173${basePath}/admin/`));
