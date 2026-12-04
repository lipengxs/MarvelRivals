import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
export const root=fileURLToPath(new URL('../',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.xml':'application/xml','.txt':'text/plain; charset=utf-8'};
export function previewServer(directory=root) {
  return http.createServer(async(req,res)=>{
    try {
      const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      if(pathname.split('/').some(p=>p.startsWith('.')||p.includes('\\'))){res.writeHead(403);res.end();return;}
      const base=path.resolve(directory,'.'+pathname);
      if(!base.startsWith(path.resolve(directory)+path.sep)&&base!==path.resolve(directory)){res.writeHead(403);res.end();return;}
      let file;
      for(const candidate of [base,path.join(base,'index.html'),base+'.html']) {
        if((await fs.stat(candidate).catch(()=>null))?.isFile()){file=candidate;break;}
      }
      if(!file){res.writeHead(404);res.end('Not found');return;}
      res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
      res.end(req.method==='HEAD'?undefined:await fs.readFile(file));
    }catch {res.writeHead(400);res.end('Bad request');}
  });
}
if(process.argv[1]===fileURLToPath(import.meta.url)) {
  const port=Number(process.env.PORT||4173);
  previewServer().listen(port,'127.0.0.1',()=>console.log(`Marvel Rivals preview: http://127.0.0.1:${port}`));
}
