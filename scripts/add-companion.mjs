// Import a reviewed art pack. Keep literal require paths so Metro bundles each image.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const pack = path.resolve(process.argv[2] || '.');
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const read = file => fs.readFileSync(file,'utf8');
const json = JSON.stringify;
const spec = JSON.parse(read(path.join(pack,'companion.json')));
const {id,name,bio,banner,accent,deep,background,preset,hint,metric,target,floating} = spec;
for (const value of [id,name,bio,banner,preset,hint]) assert(typeof value==='string' && value.trim());
assert(/^[a-z][a-z0-9]{1,30}$/.test(id) && !['moss','drift','constructor'].includes(id));
assert(['level','sessions','breaths','minutes','evenings','streak','code'].includes(metric));
assert(Number.isSafeInteger(target) && target>0);
for (const color of [accent,deep,background]) assert(/^#[0-9a-f]{6}$/i.test(color));
const files = new Map();
const art = new Map();
function asset(from,to) {
  const data = fs.readFileSync(path.join(pack,from));
  assert(!fs.existsSync(to), 'Existing asset '+to);
  assert(from.endsWith('.png') ? data.toString('hex',0,8)==='89504e470d0a1a0a' : data.toString('ascii',8,12)==='WEBP',from);
  art.set(to,data);
}
function insert(file,pattern,fn,expected=1) {
  const source = files.get(file) ?? read(file);
  let count=0;
  files.set(file,source.replace(pattern,(line)=>{ count++; return fn(line) }));
  assert.equal(count,expected,'Check registration points in '+file);
}
const catalog='assets/companions/catalog.ts';
const banners='src/domain/banners.ts';
const ids=read(catalog).match(/companionIds = \[(.*?)\]/)[1].match(/[a-z0-9]+/g);
assert(ids.includes(preset),'Choose an existing motion preset');
assert(!ids.includes(id) && !new RegExp("id: ['\"]"+id+"['\"]").test(read(banners)), 'ID already used');
const poses=['happy','meditating','sleeping','celebrating','comforting','surprised'];
for (const pose of poses) asset(pose+'.png','assets/companions/assets/'+id+'/'+pose+'.png');
asset('banner.webp','assets/banners/'+id+'.webp');
asset('portrait.webp','assets/portraits/'+id+'.webp');
insert(catalog,/export const companionIds = \[.*?\]/,s=>s.slice(0,-1)+", '"+id+"']");
if (floating) insert(catalog,/floatingCompanions: .*?new Set\(\[.*?\]/,s=>s.slice(0,-1)+", '"+id+"']");
insert(catalog,/^};/m,s=>`  ${id}: {
    name: ${json(name)}, accent: ${json(accent)}, background: ${json(background)},
    expressions: {
${poses.map(p=>"      "+p+": require('./assets/"+id+"/"+p+".png'),").join('\n')}
    },
  },
`+s);
insert('src/domain/companions.ts',/^} as const satisfies/m,s=>'  '+id+': '+json([name,hint,metric,target])+',\n'+s);
insert(banners,/^  \{ id: 'piko'.*$/m,s=>s+'\n  { id: '+json(id)+', name: '+json(banner)+', cast: ['+json(id)+'] },');
insert(banners,/export const bios = \{/,s=>s+'\n  '+id+': '+json(bio)+',');
for (const file of ['scenery.ts','Atmosphere.tsx','SceneMotion.tsx','Panorama.tsx']) {
  insert('src/ui/'+file,new RegExp('^  '+preset+': .*$', 'gm'),line=>{
    let next = line.replace('  '+preset+':','  '+id+':').replace('/'+preset+'.webp','/'+id+'.webp');
    const colors=[accent,deep,background];
    if(file==='Atmosphere.tsx') next=next.replace(/#[a-f0-9]{6}/gi,()=>colors.shift());
    return line+'\n'+next;
  },file==='Panorama.tsx'?2:1);
}
const awards='src/domain/awards.json';
const list=JSON.parse(read(awards));
const all=list.find(a=>a.id==='complete-companion-collection');
if (metric !== 'code') all.target++;
all.hint='Unlock all '+all.target+' companions';
files.set(awards,json(list,null,2)+'\n');
console.log('Validated',name,art.size,'assets and',files.size,'registrations.');
if (process.argv.includes('--apply')) {
  const originals=new Map([...files.keys()].map(file=>[file,read(file)]));
  const created=[];
  try {
    for(const [file,data] of art) {
      fs.mkdirSync(path.dirname(file),{recursive:true});
      fs.writeFileSync(file,data,{flag:'wx'});
      created.push(file);
    }
    for(const [file,data] of files) fs.writeFileSync(file,data);
  } catch(error) {
    for(const [file,data] of originals) fs.writeFileSync(file,data);
    for(const file of created) fs.unlinkSync(file);
    throw error;
  }
} else console.log('Dry run. Add --apply to install.');
