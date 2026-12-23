'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {readCues,groupCues}=require('../src/core')
const {readProject}=require('../src/project')
const {revise,range,srt,stamp}=require('../src/captions')

test('correction shifts both boundaries and groups text under the new slide without mutating the input',()=>{
  const src=Object.freeze([{t:1.003,end:1.9,text:'word'},{t:1.5,end:2.5,text:'second'}].map(Object.freeze))
  const {lines}=revise(src,500,new Map([[1,' fixed ']]))
  assert.deepEqual(lines,[{t:1.503,end:2.4,text:'word'},{t:2,end:3,text:'fixed'}])
  assert.deepEqual(groupCues([{start:0},{start:2}],lines),[[lines[0]],[lines[1]]])
  assert.equal(src[1].text,'second')
  assert.deepEqual(revise(lines,-500).lines.map(c=>c.end),[1.9,2.5])
})

test('marks clipped, skipped and late captions separately, including exact zero',()=>{
  const cues=[{t:1,end:2,text:'before'},{t:1.5,end:2.5,text:'cross'},{t:2,end:4,text:'zero'},
    {t:6,end:8,text:'late'}]
  assert.deepEqual(revise(cues,-2000,new Map(),4),{
    skipped:1,clipped:1,beyond:1,
    lines:[{t:0,end:0.5,text:'cross'},{t:0,end:2,text:'zero'},{t:4,end:6,text:'late'}]
  })
  assert.throws(()=>revise(cues,.5),/time/)
  assert.throws(()=>revise(cues,0,new Map([[0,'  ']])),/empty/)
})

test('SRT reopens with literal tags, milliseconds, long hours, overlaps and separate speakers',()=>{
  const src=[{t:3599.999,end:3601.003,text:'<i> & &amp; <v Person>'},
    {t:3599.999,end:3602,text:'第二句'},{t:360000,end:360002,text:'終'}]
  const out=srt(src)
  assert.match(out,/00:59:59,999 --> 01:00:01,003/)
  assert.match(out,/100:00:00,000/)
  assert.match(out,/&lt;i&gt; &amp;/)
  assert.deepEqual(readCues(out),src)
  assert.equal(stamp(-1),'−00:00:00.001')
  assert.equal(revise(src,0,new Map([[1,'new']])).lines[0].text,src[0].text)
})

test('old project end times are inferred for SRT but remain absent from the project',()=>{
  const cues=[{t:1,text:'one'},{t:2.2,text:'two'},{t:7,text:'three'}]
  assert.deepEqual(readCues(srt(cues)).map(c=>c.end),[2.2,5.2,10])
  assert.equal('end' in revise(cues,-300).lines[0],false)
  assert.deepEqual(range([{t:1.0002,end:1.0003}],0),{from:1000,to:1001})
})

test('project parser retains source durations and rejects inverted or non-numeric ends',()=>{
  const project={format:'SlideSnips',version:1,video:{name:'',duration:10,width:32,height:32},
    position:0,rate:1,step:2,threshold:2,crop:null,captionName:'demo.bcc',
    pages:[{start:0,at:0,note:'',src:'data:image/jpeg;base64,/9j/2Q=='}]}
  const cues=readCues(JSON.stringify({body:[{from:1,to:3.4,content:'hi'}]}))
  const read=end=>readProject(JSON.stringify({...project,cues:[{...cues[0],end}]}))
  assert.deepEqual(read(3.4).cues,cues)
  for(const invalid of [1,.2,'3.4',null])assert.throws(()=>read(invalid))
  assert.equal('end' in read(undefined).cues[0],false)
})
