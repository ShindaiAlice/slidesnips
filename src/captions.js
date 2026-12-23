'use strict'

// Keep integer milliseconds at the file boundary. Older v1 projects only
// stored start times, so infer an end for preview/SRT without inventing an
// original end in the project data.
const Captions = (() => {
  function ms(t) {
    const n=Math.round(t*1000)
    if(!Number.isSafeInteger(n))throw Error('time')
    return n
  }
  function stamp(n,separator='.') {
    if(!Number.isSafeInteger(n))throw Error('time')
    if(n<0)return '−'+stamp(-n,separator)
    const two=x=>String(x).padStart(2,'0')
    return two(Math.floor(n/3600000))+':'+two(Math.floor(n/60000)%60)+':'+
      two(Math.floor(n/1000)%60)+separator+String(n%1000).padStart(3,'0')
  }
  function range(cues,i,offset=0) {
    const line=cues[i],start=ms(line.t)
    const next=ms(cues[i+1]?.t ?? line.t+3)
    const end=line.end===undefined ? Math.min(start+3000,next>start?next:start+3000) : ms(line.end)
    const from=start+offset,to=Math.max(start+1,end)+offset
    if(!Number.isSafeInteger(from)||!Number.isSafeInteger(to))throw Error('time')
    return {from,to}
  }
  // Changes are indexed by the original row, not the cue text or start time.
  // Two speakers may have identical timestamps.
  function revise(cues,offset,changes=new Map(),duration=Infinity) {
    const lines=[]
    let clipped=0,skipped=0,beyond=0
    for(let i=0;i<cues.length;i++){
      const {from,to}=range(cues,i,offset)
      if(to<=0){skipped++;continue}
      const original=cues[i]
      const text=(changes.get(i)??original.text).trim()
      if(!text)throw Error('empty')
      if(from<0)clipped++
      if(from/1000>=duration)beyond++
      const row={t:Math.max(0,from)/1000,text}
      if(original.end!==undefined)row.end=to/1000
      lines.push(row)
    }
    return {lines,clipped,skipped,beyond}
  }
  function srt(lines) {
    return lines.map(({text},i)=>{
      const {from,to}=range(lines,i)
      const plain=text.replace(/\s+/g,' ').trim().replace(/&/g,'&amp;')
        .replace(/</g,'&lt;').replace(/>/g,'&gt;')
      return (i+1)+'\r\n'+stamp(from,',')+' --> '+stamp(to,',')+'\r\n'+plain+'\r\n'
    }).join('\r\n')
  }
  return {ms,stamp,range,revise,srt}
})()
if(typeof module!=='undefined')module.exports=Captions
