import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
const sha='bab7735cf0bc54f20e35314d6230a1be93da0f246e5cf9c199a18a54b00f3579';
const url='https://github.com/sceneview/sceneview/releases/download/assets-v1/'+sha;
const path='public/models/mavic-cine-hd.glb';
const valid=b=>createHash('sha256').update(b).digest('hex')===sha;
let existing;
try {existing=await fs.readFile(path);} catch {}
if(!existing||!valid(existing)){
 const response=await fetch(url,{signal:AbortSignal.timeout(60000)});
 if(!response.ok)throw new Error('Drone asset download failed: '+response.status);
 const bytes=Buffer.from(await response.arrayBuffer());
 if(!valid(bytes))throw new Error('Drone asset checksum mismatch');
 await fs.mkdir('public/models',{recursive:true});
 await fs.writeFile(path,bytes);
}
console.log('Verified DJI Mavic 3 Cine asset, CC BY 4.0.');
