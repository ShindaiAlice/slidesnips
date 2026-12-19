'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const {readFileSync} = require('node:fs')
const vm = require('node:vm')
const {groupCues, mergePage, putPage, neighbors, stamp} = require('../src/core')
const {readProject, sameRecording} = require('../src/project')
const project = () => ({
  format:'SlideSnips', version:1, video:{name:'lecture.webm',duration:25,width:1280,height:720},
  position:11, rate:1.25, step:2, threshold:1.5, crop:{x:0.1,y:0.1,w:0.9,h:0.5},
  captionName:'lecture.srt', cues:[{t:0,text:'Hello'},{t:10,text:'Next lesson'}],
  pages:[0,10].map(start=>({start,at:start+1,src:'data:image/jpeg;base64,/9j/2Q==',note:'Note',starred:start===10}))
})
test('editable data round-trips without a media URL or unexpected keys',()=>{
  const p = project()
  const raw = JSON.stringify({...p, external:'https://example.invalid', video:{...p.video,url:'file:///tmp/a.mp4'}})
  const loaded = readProject(raw)
  const {format,version,...expected} = p
  assert.deepEqual(loaded,expected)
  assert.equal(sameRecording(loaded.video,{videoWidth:1280,videoHeight:720,duration:25.02}),true)
  assert.equal(sameRecording(loaded.video,{videoWidth:1280,videoHeight:720,duration:29}),false)
  assert.equal(sameRecording(loaded.video,{videoWidth:1280,videoHeight:700,duration:25}),false)
})
test('bad files, caption documents and invalid project records are rejected',()=>{
  const cases = [
    p=>p.version++,p=>p.format='',p=>p.video.name='../video.mp4',p=>p.video.width=0,
    p=>p.rate=999,p=>p.threshold=0,p=>p.position=26,p=>p.crop.h=2,p=>p.pages=[],
    p=>p.cues.reverse(),p=>p.cues[0].text=null,p=>p.pages[0].note=1,p=>p.pages.reverse(),
    p=>p.pages[0].starred='true',p=>p.pages[1].at=-1,
    p=>p.pages[0].src='https://example.invalid/frame.jpg',
    p=>p.pages[0].src='data:image/jpeg;base64,/9j/" onload="stop'
  ]
  assert.throws(()=>readProject('{"body":[]}'))
  assert.throws(()=>readProject('not json'))
  for (const corrupt of cases) {
    const p = project()
    corrupt(p)
    assert.throws(()=>readProject(JSON.stringify(p)),String(corrupt))
  }
})
test('next and previous use the ordered filtered indices',()=>{
  assert.deepEqual(neighbors([2,4,9],3),{previous:2,next:4})
  assert.deepEqual(neighbors([2,4,9],4),{previous:2,next:9})
  assert.deepEqual(neighbors([],0),{previous:undefined,next:undefined})
  assert.deepEqual(neighbors([0,3],-1),{previous:undefined,next:0})
  assert.deepEqual(neighbors([0,3],3),{previous:0,next:undefined})
})
test('replacing, inserting and merging retain stars and notes',()=>{
  const {pages} = project()
  putPage(pages,10,'image')
  assert.equal(pages[1].starred,true)
  putPage(pages,7,'other')
  mergePage(pages,2)
  assert.equal(pages[1].starred,true)
  assert.equal(pages[1].note,'Note')
  mergePage(pages,1)
  assert.equal(pages[0].starred,true)
  assert.equal(pages[0].note,'Note\nNote')
})
test('reader includes marked slides but leaves editor art and media out',()=>{
  const code = readFileSync(require.resolve('../src/reader'),'utf8')
  const handout = vm.runInNewContext(code+'\n;handout',{stamp,groupCues})
  const {pages,cues} = project()
  const html = handout('color',pages,cues,true)
  assert.equal(html.match(/<article data-starred>/g).length,1)
  assert.match(html,/★ Starred/)
  assert.doesNotMatch(html,/image\/webp|data:video|lecture\.webm/)
  assert.equal(html.match(/<article/g).length,2)
})
