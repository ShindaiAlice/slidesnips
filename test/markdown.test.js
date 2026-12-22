'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const {archive,plain}=require('../src/markdown')
const pages=[0,10,20].map((start,i)=>({
  start,at:start+3,starred:i===1,note:i===1?'复习\n对比背景':'private '+i,
  src:'data:image/jpeg;base64,'+Buffer.from([255,216,255,i]).toString('base64')
}))
const cues=[{t:9.5,text:'first only'},{t:10,text:'second only'},{t:19.99,text:'仍在第二页'},{t:20,text:'third only'}]
async function unzip(blob) {
  const zip=Buffer.from(await blob.arrayBuffer()),files=new Map()
  let i=0
  while(zip.readUInt32LE(i)===0x04034b50) {
    assert.equal(zip.readUInt16LE(i+6),0x800)
    assert.equal(zip.readUInt16LE(i+8),0)
    const size=zip.readUInt32LE(i+18),start=i+30+zip.readUInt16LE(i+26)
    const name=zip.subarray(i+30,start).toString()
    files.set(name,zip.subarray(start,start+size))
    i=start+size
  }
  assert.equal(zip.readUInt32LE(i),0x02014b50)
  assert.equal(zip.readUInt32LE(zip.length-22),0x06054b50)
  assert.equal(zip.readUInt16LE(zip.length-12),files.size)
  return files
}
test('a filtered lesson keeps slide numbers, owning captions and only selected images',async()=>{
  const {blob,filename}=archive('色彩的语言',pages,cues,false,[1])
  assert.equal(filename,'SlideSnips-色彩的语言-selection.zip')
  const entries=await unzip(blob),root='SlideSnips-色彩的语言-selection/'
  assert.equal(entries.size,2)
  assert.deepEqual([...entries.get(root+'images/slide-002.jpg')],[255,216,255,1])
  const md=entries.get(root+'notes.md').toString()
  for(const s of ['第 2 页 · 00:10 ★','images/slide-002.jpg','> 复习','> 对比背景','00:19','second only','仍在第二页'])assert.ok(md.includes(s),s)
  assert.doesNotMatch(md,/first only|third only|private|00:20/)
})
test('all slides, literal text, no path traversal or remote embeds',async()=>{
  const {blob,filename}=archive('../../Lesson 5\\NUL',pages,[{t:11,text:'<img src=x> ![outside](url) ![[x]]'}],true)
  assert.equal(filename,'SlideSnips-Lesson-5-NUL.zip')
  const entries=await unzip(blob)
  assert.equal(entries.size,4)
  for(const path of entries.keys())assert.doesNotMatch(path,/\.\.|\\|:/)
  const md=entries.get('SlideSnips-Lesson-5-NUL/notes.md').toString()
  assert.match(md,/Slide 2 · 00:10 ★/)
  assert.doesNotMatch(md,/<img|!\[\[|!\[outside|base64/)
  assert.equal(plain('60% + 30% = 90%'),'60% + 30% = 90%')
  assert.equal(md.match(/!\[Slide \d+\]\(images\/slide-\d{3}\.jpg\)/g).length,3)
  assert.equal(plain('[x]\n- heading\n# note'),String.raw`\[x\]
\- heading
\# note`)
})
test('missing images, empty, unsorted and duplicate selections fail before download',()=>{
  for(const list of [[],[0,0],[2,0],[-1],[.1],[3]])assert.throws(()=>archive('x',pages,cues,false,list))
  assert.throws(()=>archive('x',[{...pages[0],src:'http://example.org/x'}],[],false),/JPEG/)
})
