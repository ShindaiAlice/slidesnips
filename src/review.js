'use strict'

function rememberTrack() {
  previousEdit={track:{cues,subName,demoCaptions}}
  $('undo').hidden=false
}
function downloadSrt(lines) {
  try{
    download(Captions.srt(lines),'application/x-subrip',title()+'.srt')
  }catch{
    notice(tr('无法导出，请检查字幕时间。','Check caption times and try again.'))
  }
}
$('srt').onclick=()=>downloadSrt(cues)

// The modal owns a draft. Seeking through lines or downloading an SRT never
// mutates the active track. Applying is one undoable edit.
;(()=>{
  const panel=$('captionPanel'),offset=$('offset'),text=$('cueText')
  const line=$('cueIndex'),allow=$('allowSkip')
  let index=0,anchor=0,draft=null
  const changes=new Map()
  function refresh() {
    const warning=$('proofSummary')
    warning.classList.remove('warn')
    const info=[]
    let invalid
    if(!offset.validity.valid||!Number.isFinite(offset.valueAsNumber)){
      invalid=tr('偏移请精确到毫秒。','Enter a shift to the nearest millisecond.')
    }else if(!text.value.trim()){
      invalid=tr('字幕不能为空。','A caption cannot be empty.')
    }
    draft=null
    $('cueTime').textContent=''
    $('skipLabel').hidden=true
    if(!invalid){
      try{
        const shift=Captions.ms(offset.valueAsNumber)
        const {from,to}=Captions.range(cues,index,shift)
        $('cueTime').textContent=Captions.stamp(from)+' → '+Captions.stamp(to)
        draft=Captions.revise(cues,shift,changes,recording().duration)
        const {clipped,skipped,beyond,lines}=draft
        info.push(tr('改字 '+changes.size+' 句，保留 '+lines.length+' 句。',
          changes.size+' edited · '+lines.length+' kept.'))
        if(clipped)info.push(tr(clipped+' 句将从零秒开始。',clipped+' will start at zero.'))
        if(beyond)info.push(tr(beyond+' 句超过片长，仍会保留。',beyond+' start beyond the video and will be kept.'))
        if(skipped)info.push(tr(skipped+' 句完全早于视频。',skipped+' end before the video starts.'))
        if(!lines.length)invalid=tr('没有可保留的字幕，请减小偏移。','No lines would remain. Reduce the shift.')
        $('skipLabel').hidden=!skipped||!lines.length
        warning.classList.toggle('warn',!!(clipped||skipped||beyond))
      }catch{
        invalid=tr('请检查偏移和字幕时间。','Check the shift and caption times.')
      }
    }
    if(invalid)warning.classList.add('warn')
    warning.textContent=invalid||info.join(' ')
    const blocked=!!invalid||!draft||!!(draft.skipped&&!allow.checked)
    $('draftSrt').disabled=blocked
    $('applyTrack').disabled=blocked||(!changes.size&&!offset.valueAsNumber)
    $('prevCue').disabled=index===0||!text.value.trim()
    $('nextCue').disabled=index===cues.length-1||!text.value.trim()
    line.disabled=!text.value.trim()
  }
  function select(i) {
    index=Number.isSafeInteger(i)?Math.min(cues.length-1,Math.max(0,i)):index
    line.value=index+1
    text.value=changes.get(index)??cues[index].text
    refresh()
  }
  function resetShift() {
    allow.checked=false
    refresh()
  }
  function shift(ms) {
    offset.value=ms/1000
    resetShift()
  }
  $('proofread').onclick=()=>{
    if(!cues.length||busy)return
    video.pause()
    anchor=position()
    changes.clear()
    offset.value=0
    allow.checked=false
    line.max=cues.length
    $('cueCount').textContent='/ '+cues.length
    $('syncTime').textContent=Captions.stamp(Captions.ms(anchor))
    $('estimate').hidden=!cues.some(c=>c.end===undefined)
    select(cues.findLastIndex(c=>c.t<=anchor))
    panel.showModal()
    panel.scrollTop=0
  }
  $('prevCue').onclick=()=>select(index-1)
  $('nextCue').onclick=()=>select(index+1)
  line.onchange=()=>select(line.valueAsNumber-1)
  line.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();line.blur();text.focus()}}
  text.oninput=()=>{
    if(text.value.trim()===cues[index].text)changes.delete(index)
    else changes.set(index,text.value)
    refresh()
  }
  offset.oninput=resetShift
  $('zero').onclick=()=>shift(0)
  $('earlier').onclick=()=>shift(Math.round((offset.valueAsNumber||0)*1000)-500)
  $('later').onclick=()=>shift(Math.round((offset.valueAsNumber||0)*1000)+500)
  $('syncCue').onclick=()=>shift(Math.round(anchor*1000)-Math.round(cues[index].t*1000))
  allow.onchange=refresh
  $('draftSrt').onclick=()=>{if(draft)downloadSrt(draft.lines)}
  $('closeCaptions').onclick=()=>panel.close()
  panel.onclose=()=>{draft=null;changes.clear();text.value=''}
  $('applyTrack').onclick=()=>{
    if(!draft||$('applyTrack').disabled)return
    rememberTrack()
    cues=draft.lines
    demoCaptions=false
    dirty=trackChanged=true
    panel.close()
    render()
    revealSlide()
    notice(tr('已更新全课字幕，可撤销。','Captions updated. Undo is available.'))
  }
})()
