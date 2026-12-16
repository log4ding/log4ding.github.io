import {readdir,readFile,writeFile} from 'node:fs/promises';
// 러닝 패스마다 chapters/(기본)·advanced/(심화) JSON을 읽어 catalog.json을 만듭니다.
for(const course of ['k8s','network-server']){
 const chapters=[];
 for(const [folder,track] of [['chapters','basic'],['advanced','advanced']]){
  const base=new URL(`../${course}/${folder}/`,import.meta.url);
  for(const file of (await readdir(base)).filter(n=>n.endsWith('.json')).sort()) chapters.push({...JSON.parse(await readFile(new URL(file,base),'utf8')),track});
 }
 if(new Set(chapters.map(c=>c.id)).size!==chapters.length)throw new Error(course+': Duplicate id');
 for(const c of chapters)if(!c.title||!c.slides?.length)throw new Error(course+': Invalid chapter '+c.id);
 await writeFile(new URL(`../${course}/catalog.json`,import.meta.url),JSON.stringify(chapters,null,2));
 console.log(course+': Built',chapters.length,'chapters /',chapters.reduce((n,c)=>n+c.slides.length,0),'slides');
}
