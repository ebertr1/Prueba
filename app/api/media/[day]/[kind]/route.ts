import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { mediaDirectory, mediaName, mergeLetters, readStore } from "../../../../../lib/calendar-store";
import { editorAccess } from "../../../../../lib/editor-auth";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const mime: Record<string,string> = {".jpg":"image/jpeg",".jpeg":"image/jpeg",".png":"image/png",".webp":"image/webp",".mp3":"audio/mpeg",".m4a":"audio/mp4",".aac":"audio/aac",".ogg":"audio/ogg",".wav":"audio/wav",".webm":"audio/webm"};
export async function GET(request:Request, context:{params:Promise<{day:string;kind:string}>}) {
  const {day,kind}=await context.params;
  const id=Number(day);
  const notFound=()=>new Response("No disponible",{status:404,headers:{"Cache-Control":"no-store"}});
  if(kind!=="photo"&&kind!=="audio")return notFound();
  const preview=new URL(request.url).searchParams.get("preview")==="1";
  if(preview){const denied=editorAccess(request);if(denied)return denied;}
  try {
    const store=await readStore();
    const letter=mergeLetters(store).find(d=>d.id===id);
    if(!letter||(!preview&&Date.now()<letter.release))return notFound();
    const name=mediaName(id,kind,store);
    if(!name||path.basename(name)!==name)return notFound();
    const type=mime[path.extname(name).toLowerCase()];
    if(!type||!type.startsWith(kind==="photo"?"image/":"audio/"))return notFound();
    const file=path.join(mediaDirectory,name);
    const info=await stat(file);
    if(!info.isFile()) return notFound();
    const data=await readFile(file);
    const headers:Record<string,string>={"Content-Type":type,"Cache-Control":"no-store, private","Accept-Ranges":"bytes","X-Content-Type-Options":"nosniff"};
    const range=request.headers.get("range");
    if(range) {
      const match=/^bytes=(\d*)-(\d*)$/.exec(range);
      const invalid=()=>new Response(null,{status:416,headers:{...headers,"Content-Range":"bytes */"+data.length}});
      if(!match||(!match[1]&&!match[2]))return invalid();
      const start=match[1]?Number(match[1]):Math.max(0,data.length-Number(match[2]));
      const end=match[1]&&match[2]?Math.min(data.length-1,Number(match[2])):data.length-1;
      if(start<0||start>=data.length||end<start)return invalid();
      return new Response(new Uint8Array(data.subarray(start,end+1)),{status:206,headers:{...headers,"Content-Range":`bytes ${start}-${end}/${data.length}`,"Content-Length":String(end-start+1)}});
    }
    return new Response(new Uint8Array(data),{headers:{...headers,"Content-Length":String(data.length)}});
  }catch{return notFound();}
}
