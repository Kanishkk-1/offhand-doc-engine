import fs from 'fs';import {createRequire} from 'module';const sharp=createRequire(import.meta.url)('sharp');
const [ind,procs,out,w='560']=process.argv.slice(2);const W=+w;const d=new URL('../',import.meta.url).pathname;
const rows=[];for(const p of procs.split(',')){const j=JSON.parse(fs.readFileSync(d+`lib/data/${ind}.${p}.json`));for(const s of ['typical','messy']){rows.push(j.sets[s].docs.map(x=>x.file))}}
const tiles=[];let y=0;for(const r of rows){let x=0,h=0;for(const f of r){const b=await sharp(d+'public/papers/'+f+'.webp').resize(W).toBuffer({resolveWithObject:true});tiles.push({input:b.data,left:x,top:y});x+=W+8;h=Math.max(h,b.info.height)}y+=h+8}
await sharp({create:{width:Math.max(...rows.map(r=>r.length))*(W+8),height:y,channels:3,background:'#789'}}).composite(tiles).jpeg({quality:80}).toFile(out);
