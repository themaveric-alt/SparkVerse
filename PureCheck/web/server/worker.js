export default {async fetch(req,env){
 const url=new URL(req.url),p=url.pathname;
 const json=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'private, no-store'}});
 try{
 if(p.startsWith('/pack/')&&Object.hasOwn(packs,p.slice(6)))return new Response(Uint8Array.from(atob(packs[p.slice(6)]),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/jpeg','Cache-Control':'public,max-age=86400'}});
 if(Object.hasOwn(assets,p))return new Response(assets[p],{headers:{'Content-Type':p==='/'?'text/html;charset=utf-8':p.endsWith('.css')?'text/css':'application/javascript'}});
 if(p==='/api/featured')return json(featured.map(normalizeProduct).map(p=>({...p,summary:decode(p)})));
 if(p==='/api/search'){const q=(url.searchParams.get('q')||'').trim();return json(q.length>=2&&q.length<=100?await catalogSearch(q):{items:[]})}
 if(p==='/api/decode'&&req.method==='POST'){const data=await req.text();if(data.length>20000)return json({error:'Label too large'},413);return json(decode(JSON.parse(data)))}
 const uid=req.headers.get('oai-authenticated-user-id');
 if(!uid)return json({error:'Sign in to the private workspace.'},401);
 if(req.method!=='GET'&&req.headers.get('Origin')&&req.headers.get('Origin')!==url.origin)return json({error:'Origin mismatch'},403);
 if(p==='/api/library'&&req.method==='GET'){const rows=await env.DB.prepare('SELECT kind,id,payload FROM records WHERE owner=? ORDER BY updated DESC LIMIT 200').bind(uid).all();return json(rows.results.map(r=>({...JSON.parse(r.payload),kind:r.kind,id:r.id})))}
 const m=p.match(/^\/api\/library\/(saved|history|comparisons|cards)\/([a-f0-9]{32})$/);
 if(m&&req.method==='DELETE'){await env.DB.prepare('DELETE FROM records WHERE owner=? AND kind=? AND id=?').bind(uid,m[1],m[2]).run();return json({ok:true})}
 if(m&&req.method==='PUT'){const payload=await req.text();if(payload.length>100000)return json({error:'Record too large'},413);const x=JSON.parse(payload);if(!x.name||!Array.isArray(x.watch))throw Error('Invalid report');await env.DB.prepare('INSERT INTO records(owner,kind,id,payload,updated) VALUES (?,?,?,?,?) ON CONFLICT(owner,kind,id) DO UPDATE SET payload=excluded.payload,updated=excluded.updated').bind(uid,m[1],m[2],payload,Date.now()).run();return json({ok:true})}
 const a=p.match(/^\/api\/assets\/(labels|cards)\/([a-f0-9]{32})$/);
 if(a&&req.method==='PUT'){const buf=await req.arrayBuffer(),type=req.headers.get('Content-Type')||'';if(buf.byteLength>4194304||!/^image\/(jpeg|webp|png)$/.test(type))return json({error:'Use a PNG, JPEG or WebP under 4 MB.'},400);await env.BUCKET.put(uid+'/'+a[1]+'/'+a[2],buf,{httpMetadata:{contentType:type}});return json({ok:true})}
 return json({error:'Unknown route'},404)
 }catch(e){return json({error:e instanceof SyntaxError?'Invalid input':p==='/api/decode'?e.message:'The cloud request failed. Please retry.'},400)}
}};
