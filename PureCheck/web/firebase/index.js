import {onRequest} from 'firebase-functions/v2/https';
import worker from './worker.js';
export const api=onRequest({region:'us-central1',maxInstances:5},async(req,res)=>{
 const url=new URL(req.originalUrl,'https://purecheck.invalid');
 if(!['/api/decode','/api/featured','/api/search'].includes(url.pathname)&&!url.pathname.startsWith('/pack/')){res.sendStatus(404);return}
 const r=await worker.fetch(new Request(url,{method:req.method,body:req.method==='POST'?req.rawBody:undefined}),{});
 res.status(r.status);r.headers.forEach((v,k)=>res.set(k,v));res.send(Buffer.from(await r.arrayBuffer()));
});
