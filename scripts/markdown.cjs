'use strict'
// Optional offline smoke test and bilingual sample generator.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const {pathToFileURL}=require('node:url')

async function run() {
  const out=process.argv[2]
  if(out)fs.mkdirSync(out,{recursive:true})
  const channel=process.env.BROWSER_CHANNEL||(process.platform==='win32'?'msedge':'chrome')
  const browser=await chromium.launch({channel})
  try{
    for(const lang of ['zh','en']){
      const p=await browser.newPage({offline:true,viewport:{width:1440,height:930}})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
      p.setDefaultTimeout(12000)
      await p.goto(pathToFileURL(path.resolve('index.html')).href+'?lang='+lang)
      await p.waitForSelector('#page4')
      await p.click('#page2 .star')
      await p.click('#page2 .note')
      await p.fill('#page2 textarea',lang==='zh'?'同一块灰色，换个背景看起来就变了。':'The same gray looks different against a different background.')
      await p.click('#page2 .cue')
      await p.click('#starred')
      await p.click('#save')
      assert.ok(await p.isVisible('#selection'))
      const save=async(id,name,total)=>{
        const event=p.waitForEvent('download')
        await p.click(id)
        const file=await event
        assert.ok(file.suggestedFilename().endsWith('.zip'))
        const data=fs.readFileSync(await file.path())
        assert.equal(data.readUInt16LE(data.length-12),total+1)
        if(out)await file.saveAs(path.join(out,name+(lang==='en'?'.en':'')+'.zip'))
      }
      await save('#selection','color-selected',1)
      await p.click('#save')
      await save('#markdown','color-markdown',5)
      await p.evaluate(()=>document.getElementById('toast').hidden=true)
      for(const width of [1440,1024,800,600,375,320]){
        await p.setViewportSize({width,height:width<610?820:930})
        await p.click('#save')
        await p.waitForTimeout(80)
        const box=await p.locator('#options').boundingBox()
        assert.ok(box.x>=0 && box.x+box.width<=width,lang+' menu at '+width)
        if(out&&(width===1440||width===375))await p.screenshot({path:path.join(out,lang+'-notes-'+width+'.png')})
        await p.keyboard.press('Escape')
      }
      await p.fill('#search','no match at all')
      await p.click('#save')
      assert.equal(await p.isDisabled('#selection'),true)
      assert.equal(await p.isDisabled('#markdown'),false)
      await p.keyboard.press('Escape')
      await p.fill('#search','')
      await p.click('#starred')
      await p.click('#save')
      assert.equal(await p.isVisible('#selection'),false)
      assert.deepEqual(errors,[])
      await p.close()
    }
    console.log('Offline Markdown export passed for full, filtered and empty results in both languages.')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e.stack.slice(0,800));process.exitCode=1})
