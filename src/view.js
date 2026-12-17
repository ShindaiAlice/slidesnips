'use strict'
const $ = id => document.getElementById(id)
const video = $('movie')
const demoURL = video.src
let demoCaptions = false
const icons = {
  play:'M6 4v16l14-8z', pause:'M7 4v16M17 4v16',
  mute:'M11 4 5 9H2v6h3l6 5zM16 9l6 6M16 15l6-6',
  volume:'M11 4 5 9H2v6h3l6 5zM15 8q4 4 0 8M18 5q7 7 0 14',
  full:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',
  shield:'M12 2 3 6v5q1 8 9 11 8-3 9-11V6zM8 12l3 3 5-6',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2M12 17h.01',
  folder:'M3 18V5h7l2 3h9v3M3 19l3-8h16l-3 8z',
  download:'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5',
  down:'m6 9 6 6 6-6', file:'M5 3h10l4 4v14H5zM9 12h6m-6 4h6',
  print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6z',
  crop:'M6 2v16h16M2 6h16v16',
  captions:'M2 5h20v14H2zM6 11h3m3 0h6M6 15h7m3 0h2',
  scan:'M3 8V4h5m8 0h5v4m0 8v4h-5M8 20H3v-4m0-4h18',
  plus:'M12 4v16M4 12h16', close:'M6 6l12 12M18 6 6 18',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  note:'m4 16 13-13 4 4-13 13-5 1zM14 6l4 4',
  replace:'M3 7h5l2-3h4l2 3h5v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  merge:'M18 19v-5q0-3-4-3H6m5 5-5-5 5-5'
}
function icon(name) {
  const i = document.createElement('i')
  i.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name]}" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="${name==='pause'?4:1.8}" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  return i.firstChild
}
document.querySelectorAll('[data-icon]').forEach(el=>el.prepend(icon(el.dataset.icon)))
const labels = [...document.querySelectorAll('[data-en]')]
labels.forEach(el=>el.dataset.zh = el.textContent)
let en = !navigator.language.startsWith('zh')
const tr = (zh,eng) => en ? eng : zh
let pages = [], cues = [], fileName = '', subName = '', dirty = false, busy = false
let region = null, cropping = false, abort, sourceURL, toastTimer
const title = () => fileName ? fileName.replace(/\.[^.]+$/, '') : tr('色彩的语言','The language of color')
function notice(msg) {
  clearTimeout(toastTimer)
  $('toast').textContent = msg
  $('toast').hidden = false
  toastTimer = setTimeout(()=>$('toast').hidden = true, 4100)
}
function setLanguage() {
  document.documentElement.lang = tr('zh-CN','en')
  labels.forEach(el=>el.textContent = el.dataset[tr('zh','en')])
  $('lang').lastChild.textContent = tr('EN','中文')
  $('search').placeholder = tr('搜索字幕或笔记','Search captions or notes')
  $('search').ariaLabel = $('search').placeholder
  if (demoCaptions) {
    loadDemoCaptions()
    $('search').value = ''
  }
  updatePlayer()
  render()
}
function loadDemoCaptions() {
  cues = readCues($(tr('demoText','demoEnglish')).content.textContent)
  subName = tr('colors.srt','colors.en.srt')
}
function flag(btn, sym, label) {
  btn.replaceChildren(icon(sym))
  btn.title = btn.ariaLabel = label
}
function updatePlayer() {
  flag($('play'),video.paused?'play':'pause', video.paused ? tr('播放','Play') : tr('暂停','Pause'))
  flag($('mute'),video.muted?'mute':'volume',video.muted?tr('取消静音','Unmute'):tr('静音','Mute'))
}
function fill(el) {
  el.style.setProperty('--value', (el.value - el.min) * 100 / (el.max - el.min) + '%')
}
function updateTime() {
  const t = video.currentTime
  $('current').textContent = stamp(t)
  $('seek').value = t
  fill($('seek'))
  const i = pages.findLastIndex(p=>p.start <= t)
  const active = $('list').querySelector('.active')
  const next = $('page'+i)
  if (active !== next) {
    active?.classList.remove('active')
    next?.classList.add('active')
    if (next && !video.paused && !$('list').matches(':hover,:focus-within') && !$('search').value) {
      const y = next.getBoundingClientRect().top - $('list').getBoundingClientRect().top
      if (y < 0 || y+next.offsetHeight > $('list').clientHeight) $('list').scrollTop += y
    }
  }
}
function jump(t) {
  video.currentTime = t
  updateTime()
}
function togglePlay() {
  if (cropping) return
  if (video.paused) video.play().catch(()=>notice(tr('无法播放该视频','Cannot play video')))
  else video.pause()
}
$('play').onclick = togglePlay
video.onplay = video.onpause = updatePlayer
video.ontimeupdate = updateTime
$('seek').oninput = e=>jump(+e.target.value)
$('mute').onclick = ()=>{ video.muted = !video.muted; updatePlayer() }
$('full').onclick = async () => {
  try {
    video.controls = true
    await video.requestFullscreen()
  } catch { video.controls = false; notice(tr('浏览器不支持全屏','Fullscreen unavailable')) }
}
document.onfullscreenchange = ()=>{ video.controls = !!document.fullscreenElement }
$('lang').onclick = ()=>{en = !en; setLanguage()}
$('help').onclick = ()=>$('guide').showModal()
$('exit').onclick = ()=>$('guide').close()
$('threshold').oninput = ()=>{
  fill($('threshold'))
  $('percent').textContent = $('threshold').value+'%'
}

function make(tag, cls, text) {
  const el = document.createElement(tag)
  if (cls) el.className = cls
  if (text !== undefined) el.textContent = text
  return el
}
function render() {
  $('sample').hidden = !!fileName
  $('name').textContent = title()
  const duration = Number.isFinite(video.duration) ? video.duration : 0
  $('meta').textContent = [stamp(duration), video.videoWidth+' × '+video.videoHeight,
    cues.length + tr(' 条字幕',' captions')].join('   ·   ')
  $('end').textContent = stamp(duration)
  $('seek').max = duration || 1
  $('subName').textContent = subName || tr('可选，支持 SRT / VTT / BCC','Optional SRT / VTT / BCC')
  $('remove').hidden = !subName
  $('save').disabled = !pages.length || busy
  const q = $('search').value.trim().toLowerCase()
  const groups = groupCues(pages, cues)
  const result = document.createDocumentFragment()
  pages.forEach((p,i)=>{
    const lines = groups[i]
    if (q && ![p.note,stamp(p.start),...lines.map(c=>c.text)].some(s=>s.toLowerCase().includes(q))) return
    result.append(pageRow(p,i,lines,q))
  })
  const count = result.childElementCount
  $('count').textContent = q ? count+' / '+pages.length : count
  if (!count) result.append(make('p','empty',pages.length ? tr('没有匹配的课页','No matches') :
    tr('点击「提取课页」自动识别换页，或手动截取当前帧。','Extract slides automatically or capture a frame.')))
  $('list').replaceChildren(result)
  updateTime()
}
function pageRow(p,i,lines,q) {
  const row = make('article','item')
  row.id = 'page'+i
  const thumb = make('button','thumb')
  const img = make('img')
  img.loading = 'lazy'
  img.src = p.src
  img.alt = tr('跳到第 ','Go to slide ')+(i+1)+tr(' 页','')
  thumb.append(img,make('span','',String(i+1).padStart(2,'0')))
  thumb.onclick = ()=>jump(p.start)
  const detail = make('div','detail')
  const tools = make('div','tools')
  const time = make('button','time',stamp(p.start))
  time.onclick = thumb.onclick
  tools.append(time,make('div','spacer'))
  detail.append(tools)
  for (const {t,text} of lines) {
    const btn = make('button','cue',text)
    const pos = text.toLowerCase().indexOf(q)
    if (q && pos>=0) btn.replaceChildren(text.slice(0,pos),make('mark','',text.slice(pos,pos+q.length)),text.slice(pos+q.length))
    btn.title = stamp(t)
    btn.onclick = ()=>jump(t)
    detail.append(btn)
  }
  const note = make('textarea')
  note.rows = 2
  note.placeholder = note.ariaLabel = tr('写下这一页的笔记…','Add a note…')
  note.value = p.note
  note.hidden = !p.note
  detail.append(note)
  function tool(sym, label, act) {
    const btn = make('button','icon '+sym)
    flag(btn,sym,label)
    btn.onclick = act
    tools.append(btn)
    return btn
  }
  const pen = tool('note',tr('编辑笔记','Edit note'),()=>{
    note.hidden = !note.hidden
    if (!note.hidden) note.focus()
  })
  note.oninput = ()=>{
    p.note = note.value
    dirty = true
    pen.classList.toggle('hasnote',!!p.note)
  }
  pen.classList.toggle('hasnote',!!p.note)
  tool('replace',tr('用当前帧替换图片，时间不变','Replace image with current frame, keeping time'),()=>{
    if (!canCapture()) return
    p.src = imageFrom(video,region)
    p.at = video.currentTime
    img.src = p.src
    dirty = true
    notice(tr('已替换本页图片','Image replaced'))
  })
  if (i) tool('merge',tr('并入上一页，保留文字','Merge into previous slide, keeping text'),()=>{
    mergePage(pages,i)
    dirty = true
    render()
  })
  row.append(thumb,detail)
  return row
}
$('search').oninput = render
function canCapture() {
  if (!busy && !cropping && !video.seeking && video.readyState >= 2) return true
  notice(tr('请完成框选并等待视频就绪','Finish cropping and wait for the video to load'))
  return false
}
$('snap').onclick = ()=>{
  if (!canCapture()) return
  video.pause()
  putPage(pages,video.currentTime,imageFrom(video,region))
  dirty = true
  $('search').value = ''
  render()
  $('list').querySelector('.active')?.scrollIntoView({block:'nearest'})
  notice(tr('已截取当前帧','Frame captured'))
}
