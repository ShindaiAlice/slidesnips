'use strict'
// Offline regression using the bundled recording. Optional argument saves
// sample SRTs and screenshots. Run from the repository root.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const {readCues}=require('../src/core')
const {readProject}=require('../src/project')
async function run(){
  const out=process.argv[2]
  if(out)fs.mkdirSync(out,{recursive:true})
  const channel=process.env.BROWSER_CHANNEL||(process.platform==='win32'?'msedge':'chrome')
  const b=await chromium.launch({channel})
  try{
    for(const lang of ['zh','en']){
      const p=await b.newPage({locale:lang==='zh'?'zh-CN':'en-US',viewport:{width:1440,height:1030},offline:true})
      const issues=[]
      p.setDefaultTimeout(9000)
      p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())})
      p.on('dialog',d=>d.accept())
      p.on('pageerror',e=>issues.push(e.message))
      const click=id=>p.click('#'+id)
      const save=async id=>{
        const [file]=await Promise.all([p.waitForEvent('download'),click(id)])
        return fs.readFileSync(await file.path(),'utf8')
      }
      await p.goto(pathToFileURL(path.resolve(process.argv[3]||'index.html')).href+'?lang='+lang)
      await p.waitForSelector('#page4')
      const src=readCues(fs.readFileSync(lang==='zh'?'demo/colors.srt':'demo/colors.en.srt','utf8'))
      await p.click('#page2 .cue')
      await click('proofread')
      assert.equal(await p.inputValue('#cueIndex'),'5')
      await p.fill('#cueText',' ')
      assert.equal(await p.isDisabled('#draftSrt'),true)
      await p.keyboard.press('Escape')
      await click('proofread')
      assert.equal(await p.inputValue('#cueText'),src[4].text)
      await click('earlier')
      assert.match(await p.innerText('#cueTime'),/11\.500/)
      const corrected=lang==='zh'?'背景色会改变我们对灰色的判断。':'The background changes how a shade of gray appears.'
      await p.fill('#cueText',corrected)
      for(const w of [1440,1100,850,610,390,320]){
        await p.setViewportSize({width:w,height:w<600?800:1030})
        assert.ok(await p.evaluate(()=>['captionPanel','syncCue','proofread'].every(id=>{
          const el=document.getElementById(id)
          return el.scrollWidth<=el.clientWidth+1
        }) && document.documentElement.scrollWidth<=innerWidth),lang+' width '+w)
        if(out&&(w===1440||w===390))await p.screenshot({path:path.join(out,'proof-'+lang+'-'+w+'.png')})
      }
      const result=await save('draftSrt')
      const saved=readCues(result)
      assert.equal(saved.length,10)
      assert.equal(saved[0].t,0)
      assert.equal(saved[0].end,src[0].end-.5)
      assert.deepEqual(saved[4],{t:11.5,end:src[4].end-.5,text:corrected})
      if(out)fs.writeFileSync(path.join(out,'test-cue-shift'+(lang==='en'?'.en':'')+'.srt'),result)
      await click('prevCue')
      await click('syncCue')
      assert.equal(await p.inputValue('#offset'),'3')
      await click('nextCue')
      assert.equal(await p.inputValue('#cueText'),corrected)
      await p.fill('#offset','-3')
      assert.ok(await p.isDisabled('#applyTrack'))
      await p.check('#allowSkip')
      assert.equal(readCues(await save('draftSrt')).length,9)
      await p.fill('#offset','-0.500')
      await click('applyTrack')
      assert.ok((await p.innerText('#page1')).includes(corrected))
      await click('save')
      assert.equal(await save('srt'),result)
      await click('project')
      const progress=await save('saveProject')
      assert.deepEqual(readProject(progress).cues,saved)
      await click('undo')
      await click('save')
      assert.deepEqual(readCues(await save('srt')),src)
      const reopen=async json=>{
        await p.setInputFiles('#projectFile',{name:'edit.slidesnips.json',mimeType:'application/json',buffer:Buffer.from(json)})
        await p.waitForFunction(()=>!document.getElementById('open').disabled)
        await p.waitForFunction(t=>document.getElementById('page1').textContent.includes(t),corrected)
      }
      await reopen(progress)
      await click('save')
      assert.equal(await save('srt'),result)
      const legacy=JSON.parse(progress)
      legacy.cues.forEach(c=>delete c.end)
      await reopen(JSON.stringify(legacy))
      await click('proofread')
      assert.ok(await p.isVisible('#estimate'))
      await p.keyboard.press('Escape')
      await click('remove')
      assert.ok(await p.isHidden('#proofread'))
      await click('undo')
      assert.ok(await p.isVisible('#proofread'))
      assert.deepEqual(issues,[])
      await p.close()
    }
    console.log('Offline caption draft, SRT, sync, clipping, page changes, legacy projects and undo passed.')
  }finally{await b.close()}
}
run().catch(e=>{console.error(e.stack.slice(0,600));process.exitCode=1})
