// Run after python3 preview/build.py. Re-encode only large legacy textures for the standalone file.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const input='../shared/Shitu-4.0-Beta1.html'
const html=fs.readFileSync(input,'utf8')
const cache=new Map()
const out=html.replace(/data:image\/webp;base64,([a-zA-Z0-9+/=]{18000,})/g,(full,data)=>{
  if(cache.has(data))return cache.get(data)
  const src=Buffer.from(data,'base64')
  const limit=data.length>400000?765:624
  const quality=data.length>400000?58:48
  const result=execFileSync('convert',['webp:-','-resize',limit+'x'+(data.length>400000?1280:930)+'>','-quality',String(quality),'webp:-'],{input:src})
  const replacement=result.length<src.length?'data:image/webp;base64,'+result.toString('base64'):full
  cache.set(data,replacement)
  return replacement
})
fs.writeFileSync('../shared/Shitu-Beta1.html',out)
console.log('compact preview',Buffer.byteLength(out))
