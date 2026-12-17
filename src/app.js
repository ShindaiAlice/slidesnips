'use strict'

function setBusy(value) {
  busy = value
  for (const id of ['scan','open','demo','crop','reset','threshold','step','snap','remove','subs']) $(id).disabled = value
  $('list').inert = value
  $('save').disabled = value || !pages.length
  document.querySelector('.progress').hidden = !value
  $('status').textContent = tr('准备中','Preparing')
  document.querySelector('progress').value = 0
}
async function runTask(fn) {
  if (busy) return
  setBusy(true)
  abort = new AbortController()
  try {
    await fn(abort.signal)
  } catch (e) {
    notice(abort.signal.aborted ? tr('已取消','Cancelled') : e.message)
  } finally {
    setBusy(false)
    $('scan').disabled = cropping
  }
}
$('cancel').onclick = ()=>abort?.abort()
function allowReset() {
  return !dirty || confirm(tr('继续会替换已有课页和笔记。确定继续吗？',
    'Continue and replace your current slides and notes?'))
}
window.addEventListener('beforeunload',e=>{
  if (dirty) { e.preventDefault(); e.returnValue = true }
})

function clearSearch() {
  $('search').value = ''
  $('list').scrollTop = 0
  render()
}
async function extract(signal) {
  const result = await detect(signal)
  signal.throwIfAborted()
  pages = result
  dirty = false
  clearSearch()
}
$('scan').onclick = ()=>{
  if (allowReset()) runTask(extract)
}

async function parseFile(file) {
  let data
  try {
    data = new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())
  } catch {
    throw Error(tr('读取失败，请用 UTF-8 编码保存字幕。','Save the captions as UTF-8 and try again.'))
  }
  const lines = readCues(data)
  if (!lines.length) throw Error(tr('未找到有效字幕，请检查 SRT、VTT 或 BCC 文件。','No valid SRT, VTT or BCC captions found.'))
  return lines
}

async function importFiles(files, demo=false) {
  if (busy || (!demo && !files.length)) return
  const isCaption = f=>/\.(srt|vtt|bcc|json)$/i.test(f.name)
  const captions = files.filter(isCaption)
  const videos = files.filter(f=>!isCaption(f))
  if (videos.length>1 || captions.length>1) {
    notice(tr('一次可导入一个视频和一个字幕文件。','Open one video and one caption file at a time.'))
    return
  }
  const [source] = videos, [sub] = captions
  const replacing = demo || !!source
  if (replacing && !allowReset()) return
  await runTask(async signal=>{
    const nextCues = sub ? await parseFile(sub) : []
    signal.throwIfAborted()
    if (replacing) {
      const url = demo ? demoURL : URL.createObjectURL(source)
      const probe = document.createElement('video')
      try {
        // Validate the new file before replacing a working session.
        await prepare(probe,url,signal)
        signal.throwIfAborted()
      } catch (e) {
        if (!demo) URL.revokeObjectURL(url)
        throw e
      } finally {
        release(probe)
      }
      const previous = video.src
      try {
        await prepare(video,url,signal)
      } catch (e) {
        video.src = previous
        if (!demo) URL.revokeObjectURL(url)
        throw e
      }
      if (sourceURL) URL.revokeObjectURL(sourceURL)
      sourceURL = demo ? null : url
      fileName = source?.name || ''
      dirty = false
      pages = []
      sampleCache = null
      region = null
      cropMode(false)
      if (demo) {
        $('step').value = '2'
        $('threshold').value = $('threshold').defaultValue
        $('threshold').oninput()
      }
    }
    cues = nextCues
    subName = sub?.name || ''
    demoCaptions = demo
    if (demo) loadDemoCaptions()
    clearSearch()
    if (demo) await extract(signal)
    else if (cues.some(c=>c.t >= video.duration)) notice(tr(
      '部分字幕超出视频时长，请检查是否选对文件。','Some captions exceed the video duration. Check your files.'))
  })
}
$('open').onclick = ()=>$('files').click()
$('subs').onclick = ()=>$('captions').click()
$('remove').onclick = ()=>{ demoCaptions=false; cues=[]; subName=''; clearSearch() }
$('demo').onclick = ()=>importFiles([],true)
for (const id of ['files','captions']) {
  $(id).onchange = e=>{
    const files = Array.from(e.target.files)
    e.target.value = ''
    importFiles(files)
  }
}
window.ondragover = e=>{
  e.preventDefault()
  if (!busy && e.dataTransfer.types.includes('Files')) $('drop').hidden = false
}
window.ondragleave = e=>{ if (!e.relatedTarget) $('drop').hidden = true }
window.ondrop = e=>{
  e.preventDefault()
  $('drop').hidden = true
  importFiles(Array.from(e.dataTransfer.files))
}

function toggleMenu(open) {
  $('options').hidden = !open
  $('save').setAttribute('aria-expanded',String(open))
}
$('save').onclick = ()=>toggleMenu($('options').hidden)
document.addEventListener('click',e=>{if (!e.target.closest('#save')) toggleMenu(false)})
document.addEventListener('keydown',e=>{
  if (e.key === 'Escape') {
    toggleMenu(false)
    if (cropping) cropMode(false)
  }
  if (e.code === 'Space' && e.target === document.body && !$('guide').open) {
    e.preventDefault()
    togglePlay()
  }
})
$('html').onclick = ()=>{
  const content = handout(title(),pages,cues,en)
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([content],{type:'text/html;charset=utf-8'}))
  link.download = title()+' - SlideSnips.html'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
$('print').onclick = ()=>{
  const popup = window.open('','_blank')
  if (!popup) {
    notice(tr('请允许弹窗，或导出 HTML 后打印。','Allow popups or print from the exported HTML.'))
    return
  }
  popup.document.open()
  popup.document.write(handout(title(),pages,cues,en))
  popup.addEventListener('load',()=>popup.print(),{once:true})
  popup.document.close()
}

$('threshold').oninput()
setLanguage()
importFiles([],true)
