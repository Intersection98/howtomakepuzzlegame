// Keep the tutorial's audio identical to the original game's implementation.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const source=path.resolve(root,'../主端/src');
const original=fs.readFileSync(path.join(source,'action-music.js'),'utf8');
const body=original.replace('export function createActionMusic','function createActionMusic')
  .replaceAll('import.meta.url','scriptUrl');
fs.mkdirSync(path.join(root,'assets/audio'),{recursive:true});
for(const name of fs.readdirSync(path.join(source,'audio'))){
  if(name.endsWith('.wav'))fs.copyFileSync(path.join(source,'audio',name),path.join(root,'assets/audio',name));
}
fs.writeFileSync(path.join(root,'assets/action-music.js'),
  `window.TutorialAudio=(()=>{\nconst scriptUrl=document.currentScript?.src||new URL('assets/action-music.js',document.baseURI).href;\n${body}\nreturn {createActionMusic};\n})();\n`);
console.log('Tutorial audio synced from 主端/src/action-music.js');
