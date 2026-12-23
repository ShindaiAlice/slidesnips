'use strict'

function setBusy(value) {
  busy = value
  for (const id of ['open','demo','remove','subs','proofread','project','linkMovie','starred','undo']) $(id).disabled = value
  for (const id of ['scan','crop','reset','threshold','step','snap','play','mute','full','rate']) {
    $(id).disabled = value || !!detached
  }
  if (cropping) $('scan').disabled = true
  $('list').inert = value
  $('save').disabled = $('saveProject').disabled = value || !pages.length
  document.querySelector('.progress').hidden = !value
  $('status').textContent = tr('准备中','Preparing')
  document.querySelector('progress').value = 0
  updateTime()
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
  }
}
$('cancel').onclick = ()=>abort?.abort()
function allowReset() {
  return !dirty || confirm(tr('当前有未保存的更改，确定继续吗？',
    'You have unsaved changes. Continue?'))
}
window.addEventListener('beforeunload',e=>{
  if (dirty) { e.preventDefault(); e.returnValue = true }
})

function clearSearch() {
  onlyStarred = false
  $('search').value = ''
  $('list').scrollTop = 0
  render()
}
async function extract(signal) {
  const result = await detect(signal)
  signal.throwIfAborted()
  pages = result
  forgetEdit()
  dirty = trackChanged
  clearSearch()
}
$('scan').onclick = ()=>{
  if (!pages.length || allowReset()) runTask(extract)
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

// Probe a candidate first so bad media cannot discard the current lesson.
async function switchVideo(source,signal,expected) {
  const url = source ? URL.createObjectURL(source) : demoURL
  const probe = document.createElement('video')
  try {
    await prepare(probe,url,signal)
    signal.throwIfAborted()
    if (expected && !sameRecording(expected,probe)) throw Error(tr(
      '视频时长或分辨率与进度不符，请选择原片。',
      'The duration or resolution differs. Choose the original recording.'))
    const previous = video.getAttribute('src')
    try {
      await prepare(video,url,signal)
      signal.throwIfAborted()
    } catch (e) {
      if (previous) video.src = previous
      else release(video)
      throw e
    }
  } catch (e) {
    if (source) URL.revokeObjectURL(url)
    throw e
  } finally {
    release(probe)
  }
  if (sourceURL) URL.revokeObjectURL(sourceURL)
  sourceURL = source ? url : null
  detached = null
  sampleCache = null
}

async function openProject(file,source) {
  if (busy || !allowReset()) return
  await runTask(async signal=>{
    let saved
    try {
      saved = readProject(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()))
      // Validate the thumbnails without inserting any project markup.
      for (const page of saved.pages) {
        signal.throwIfAborted()
        const frame = new Image()
        frame.src = page.src
        await frame.decode()
      }
    } catch {
      throw Error(tr('无法读取进度，请选择有效的 .slidesnips.json 文件。','Choose a valid .slidesnips.json project file.'))
    }
    signal.throwIfAborted()
    if (source || !saved.video.name) {
      await switchVideo(source,signal,saved.video)
    } else {
      release(video)
      if (sourceURL) URL.revokeObjectURL(sourceURL)
      sourceURL = sampleCache = null
      detached = {video:saved.video, position:saved.position}
    }
    fileName = saved.video.name
    subName = saved.captionName
    cues = saved.cues
    pages = saved.pages
    forgetEdit()
    region = saved.crop
    demoCaptions = trackChanged = dirty = false
    $('step').value = saved.step
    $('threshold').value = saved.threshold
    $('threshold').oninput()
    $('rate').value = saved.rate
    $('rate').onchange()
    cropMode(false)
    clearSearch()
    jump(saved.position)
    revealSlide()
    notice(detached ? tr('进度已恢复，回放时请关联原视频。','Project restored. Link the recording to play it.') :
      tr('编辑进度已恢复','Project restored'))
  })
}

async function linkRecording(source) {
  if (!detached || !source) return
  await runTask(async signal=>{
    const {video:info,position:at} = detached
    await switchVideo(source,signal,info)
    render()
    drawRegion()
    jump(at)
    revealSlide()
    notice(tr('已关联原视频','Original recording linked'))
  })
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
  if (sub && /\.slidesnips(?: \(\d+\))?\.json$/i.test(sub.name)) return openProject(sub,source)
  const replacing = demo || !!source
  if (replacing && !allowReset()) return
  await runTask(async signal=>{
    const nextCues = sub ? await parseFile(sub) : []
    signal.throwIfAborted()
    if (replacing) {
      await switchVideo(source,signal)
      fileName = source?.name || ''
      dirty = trackChanged = false
      pages = []
      forgetEdit()
      region = null
      cropMode(false)
      if (demo) {
        $('step').value = '2'
        $('threshold').value = $('threshold').defaultValue
        $('threshold').oninput()
        $('rate').value = '1'
        $('rate').onchange()
      }
    }
    if (!replacing) {
      rememberTrack()
      dirty = trackChanged = true
    }
    cues = nextCues
    subName = sub?.name || ''
    demoCaptions = demo
    if (demo) loadDemoCaptions()
    clearSearch()
    if (demo) await extract(signal)
    else if (cues.some(c=>c.t >= recording().duration)) notice(tr(
      '部分字幕超出视频时长，请检查是否选对文件。','Some captions exceed the video duration. Check your files.'))
  })
}
$('open').onclick = ()=>$('files').click()
$('loadProject').onclick = ()=>$('projectFile').click()
$('projectFile').onchange = e=>{
  const file = e.target.files[0]
  e.target.value = ''
  if (file) openProject(file)
}
$('linkMovie').onclick = ()=>$('original').click()
$('original').onchange = e=>{
  const file = e.target.files[0]
  e.target.value = ''
  if (file) linkRecording(file)
}
$('subs').onclick = ()=>$('captions').click()
$('remove').onclick = ()=>{
  rememberTrack()
  demoCaptions=false; cues=[]; subName=''; dirty=trackChanged=true; clearSearch()
}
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
  if (!busy && !$('captionPanel').open && e.dataTransfer.types.includes('Files')) $('drop').hidden = false
}
window.ondragleave = e=>{ if (!e.relatedTarget) $('drop').hidden = true }
window.ondrop = e=>{
  e.preventDefault()
  $('drop').hidden = true
  if ($('captionPanel').open) return
  const files = Array.from(e.dataTransfer.files)
  if (detached && files.length === 1 && files[0].type.startsWith('video/')) return linkRecording(files[0])
  importFiles(files)
}

function showMenu(active) {
  for (const id of ['save','project']) {
    $(id).setAttribute('aria-expanded',String(id === active))
    $($(id).getAttribute('aria-controls')).hidden = id !== active
  }
}
document.addEventListener('click',e=>{
  const btn = e.target.closest('#save,#project')
  showMenu(btn?.getAttribute('aria-expanded') === 'false' ? btn.id : null)
})
document.addEventListener('focusin',e=>{ if (!e.target.closest('.menu')) showMenu(null) })
document.addEventListener('keydown',e=>{
  if ($('captionPanel').open) return
  if (e.key === 'Escape') {
    const opener = document.querySelector('.menu button[aria-expanded=true]')
    showMenu(null)
    opener?.focus()
    if (cropping) cropMode(false)
  }
  if (e.isComposing || busy || $('guide').open ||
      document.fullscreenElement || e.target.closest('input,textarea,select,[contenteditable]')) return
  if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey && previousEdit) {
    e.preventDefault()
    $('undo').click()
  }
  if (e.altKey || e.ctrlKey || e.metaKey) return
  if (e.key === '/') {
    e.preventDefault()
    $('search').focus()
    $('search').select()
  }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault()
    navigate(e.key === 'ArrowLeft' ? 'previous' : 'next')
  }
  if (e.code === 'Space' && e.target === document.body) {
    e.preventDefault()
    togglePlay()
  }
})
function download(content,type,filename) {
  const link = document.createElement('a')
  const blob = content instanceof Blob ? content : new Blob([content],{type:type+';charset=utf-8'})
  link.href = URL.createObjectURL(blob)
  link.download = filename
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
$('html').onclick = ()=>download(handout(title(),pages,cues,en),'text/html',title()+' - SlideSnips.html')
function exportNotes(indices) {
  if (busy || !indices.length) return
  try {
    const {blob,filename}=Notes.archive(title(),pages,cues,en,indices)
    download(blob,'application/zip',filename)
    notice(tr('已打包 '+indices.length+' 页。解压后请将 notes.md 和 images 放在一起。',
      'Packed '+indices.length+(indices.length===1?' slide.':' slides.')+' Keep notes.md and images together after unzipping.'))
  } catch {
    notice(tr('打包失败。请检查截图，或筛选较少的课页后重试。','ZIP failed. Check the images or try a smaller selection.'))
  }
}
$('markdown').onclick = ()=>exportNotes(pages.map((p,i)=>i))
$('selection').onclick = ()=>exportNotes(visible)
$('saveProject').onclick = ()=>{
  const data = {format:'SlideSnips',version:1,video:recording(),position:position(),
    rate:+$('rate').value,step:+$('step').value,threshold:+$('threshold').value,crop:region,
    captionName:subName,pages,cues}
  try {
    download(JSON.stringify(data),'application/json',title()+'.slidesnips.json')
    dirty = trackChanged = false
    notice(tr('进度包含截图、字幕和笔记，请另存原视频。','Project includes slides, captions and notes. Keep the recording separately.'))
  } catch {
    notice(tr('无法保存进度，请尝试导出讲义。','Could not save the project. Try exporting a handout.'))
  }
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
