'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const {readFileSync} = require('node:fs')
const {resolve} = require('node:path')
const vm = require('node:vm')
const {readCues, stamp, groupCues, mergePage, putPage, findPages, refineCut} = require('../src/core')
const read = file=>readFileSync(resolve(__dirname,'..',file),'utf8')

test('SRT with BOM, CRLF, multiline cues, HTML entities and overlapping speech',()=>{
  assert.deepEqual(readCues('\uFEFF1\r\n00:01:01,005 --> 00:01:05,000\r\n<i>第二</i>\r\n行 &amp; more\r\n\r\n2\r\n00:01:00,100 --> 00:01:02,000\r\nFirst'),[
    {t:60.1,end:62,text:'First'},{t:61.005,end:65,text:'第二 行 & more'}
  ])
})
test('VTT identifiers, positioning, speaker and inline timestamps',()=>{
  assert.deepEqual(readCues(`WEBVTT

NOTE ignored
00:00.000 --> 00:03.000
hidden

part-1
01:20.750 --> 01:24.030 position:15%
<v Sam>Hi <01:21.522><c.red>there</c>!

00:00:00.000 --> 00:00:01.000
&lt;first&gt;`),[{t:0,end:1,text:'<first>'},{t:80.75,end:84.03,text:'Hi there!'}])
})
test('BCC in JSON sorts by seconds, retaining only complete records',()=>{
  const raw = {body:[{from:3.5,to:4,content:'字'},null,{from:-3,to:1,content:'error'},
    {from:2,to:1,content:'bad'},{from:0,to:1,content:' 第一行 '}]}
  assert.deepEqual(readCues(JSON.stringify(raw)),[{t:0,end:1,text:'第一行'},{t:3.5,end:4,text:'字'}])
})
test('malformed input and empty cues do not invent speech',()=>{
  for (const raw of ['{','{}','{"body":1}','bad','00:02 --> 00:01\nwrong','99:99 --> 01:00\ninvalid',
    '00:03 --> 00:05\n<i></i>']) assert.deepEqual(readCues(raw),[])
})
test('timestamps stay legible beyond one hour',()=>{
  assert.equal(stamp(0.05),'00:00')
  assert.equal(stamp(3601.99),'01:00:01')
})
test('all 10 demo captions map to their own page, including exact boundaries',()=>{
  const cues = readCues(read('demo/colors.srt'))
  const pages = [0,6,12,18,24].map(start=>({start}))
  assert.equal(cues.length,10)
  assert.deepEqual(groupCues(pages,cues).map(c=>c.length),[2,2,2,2,2])
})
test('insert, replace and merge preserve captions and notes',()=>{
  const pages = []
  const cues = [0,2,3,4,11].map(t=>({t}))
  putPage(pages,1,'a')
  assert.equal(pages[0].start,1)
  putPage(pages,4,'b')
  putPage(pages,2,'c')
  pages[0].note = 'A'
  pages[1].note = 'C'
  putPage(pages,2.01,'d')
  assert.deepEqual(pages.map(p=>p.src),['a','d','b'])
  assert.deepEqual(groupCues(pages,cues).map(c=>c.length),[1,2,2])
  mergePage(pages,1)
  assert.equal(pages[0].note,'A\nC')
  assert.deepEqual(groupCues(pages,cues).flat(),cues)
})

function pixels(n) {
  const data = new Uint8ClampedArray(400)
  for (let i=0;i<n;i++) data[i*4] = 230
  return data
}
const frames = (...sizes) => sizes.map((n,t)=>({t,pixels:pixels(n)}))
test('slides prefer the latest small reveal and retain revisited material',()=>{
  assert.deepEqual(findPages(frames(0,1,45,46,0,1),.02),[
    {start:0,at:1},{start:2,at:3},{start:4,at:5}
  ])
})
test('one-frame flashes and intermediate dissolves are skipped',()=>{
  assert.deepEqual(findPages(frames(0,0,90,0,0,40,90,90),.02),[
    {start:0,at:4},{start:6,at:7}
  ])
})
test('a cut between samples is refined before assigning captions',async()=>{
  const t = await refineCut({t:4,pixels:pixels(0)}, {t:6,pixels:pixels(20)}, async time=>pixels(time>=4.25 ? 20 : 0))
  assert.equal(t,4.25)
  assert.equal(groupCues([{start:0},{start:t}],[{t:4.45}])[1].length,1)
})
test('reader includes escaped text and images, with no video or outside references',()=>{
  const {handout} = vm.runInNewContext(read('src/reader.js')+'\n;({handout})',{stamp,groupCues})
  const content = handout('test <>',[{start:0,src:'data:image/jpeg;base64,AAAA',note:'</script><b>&'}],[{t:0.1,text:'<svg>'}],false)
  assert.match(content,/&lt;\/script&gt;&lt;b&gt;&amp;/)
  assert.match(content,/&lt;svg&gt;/)
  assert.match(content,/data-t="0.1"/)
  assert.doesNotMatch(content,/data:video|https?:\/\//)
  assert.equal(content.match(/<script>/g).length,1)
})
test('the portable build embeds its own assets and script parses',()=>{
  const html = read('index.html')
  assert.doesNotMatch(html,/@@\w+@@|(?:src|href)="https?:/)
  assert.match(html,/data:video\/webm;base64,/)
  const js = html.slice(html.indexOf('<script>')+8,html.indexOf('</script>'))
  new vm.Script(js)
})
