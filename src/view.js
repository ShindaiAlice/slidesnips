'use strict'
const $ = id => document.getElementById(id)
const video = $('movie')
const demoURL = video.src
let demoCaptions = false
let trackChanged = false
const icons = {
  undo:'M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2',
  previous:'M6 5v14M19 5 9 12l10 7z', next:'M18 5v14M5 5l10 7-10 7z',
  book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  settings:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  star:'m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.9-6.2-3.3-6.2 3.3L7 14.2 2 9.3l6.9-1z',
  focus:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  archive:'M3 4h18v4H3zM5 8v12h14V8M10 12h4',
  save:'M4 3h12l5 5v13H3V3zM7 3v6h9V3M8 21v-7h8v7',
  link:'M8 11l-3 3a4 4 0 0 0 6 6l3-3m2-4 3-3a4 4 0 0 0-6-6l-3 3m-2 9 8-8',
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
const language = new URLSearchParams(location.search).get('lang')
if (location.protocol === 'https:' || location.protocol === 'http:') {
  $('repo').href = 'https://github.com/ShindaiAlice/slidesnips'
  $('offline').href = $('repo').href + '/releases/latest/download/SlideSnips.html'
  $('repo').hidden = $('offline').hidden = false
}
let en = language === 'en' || (language !== 'zh' && !navigator.language.startsWith('zh'))
const tr = (zh,eng) => en ? eng : zh
let pages = [], cues = [], fileName = '', subName = '', dirty = false, busy = false
let region = null, cropping = false, abort, sourceURL, toastTimer
let detached = null, onlyStarred = false, visible = []
let previousEdit = null
const position = () => detached ? detached.position : video.currentTime
function recording() {
  if (detached) return detached.video
  return {name:fileName, duration:Number.isFinite(video.duration) ? video.duration : 0,
    width:video.videoWidth, height:video.videoHeight}
}
const title = () => fileName ? fileName.replace(/\.[^.]+$/, '') : tr('色彩的语言','The language of color')
function notice(msg) {
  clearTimeout(toastTimer)
  $('toast').textContent = msg
  $('toast').hidden = false
  toastTimer = setTimeout(()=>$('toast').hidden = true, 4100)
}
function setLanguage() {
  document.documentElement.lang = tr('zh-CN','en')
  document.title = tr('SlideSnips · 课页','SlideSnips · Lecture notes')
  labels.forEach(el=>el.textContent = el.dataset[tr('zh','en')])
  $('lang').lastChild.textContent = tr('EN','中文')
  $('search').placeholder = tr('搜索字幕或笔记','Search captions or notes')
  $('search').ariaLabel = $('search').placeholder
  for (const [id, label] of Object.entries({
    previous:tr('上一页','Previous slide'),next:tr('下一页','Next slide'),
    focus:tr('专注模式','Focus mode'),help:tr('使用说明','Help'),
    offline:tr('下载离线版','Download app'),
    rate:tr('播放速度','Playback speed'),project:tr('编辑进度','Project'),
    undo:tr('撤销上一次课页或字幕操作','Undo last slide or caption edit'),
    starred:tr('只看重点','Show starred slides'),list:tr('课页列表','Slide list'),
    full:tr('全屏','Full screen'),remove:tr('移除字幕','Remove captions')
  })) {
    $(id).ariaLabel = label
    if (id !== 'list') $(id).title = label
  }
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
// Keep references only for the rendered rows. A caption is current from its
// start until the next caption or slide, including after a backwards seek.
const rowCues = new WeakMap()
let currentCue
function highlightCue(row,t) {
  const cues = rowCues.get(row) || []
  let lo = 0, hi = cues.length
  while (lo < hi) {
    const mid = Math.floor((lo+hi)/2)
    if (cues[mid].t <= t) lo = mid+1
    else hi = mid
  }
  const target = cues[lo-1]?.button
  if (target === currentCue) return
  currentCue?.removeAttribute('aria-current')
  target?.setAttribute('aria-current','time')
  currentCue = target
}
function updateTime() {
  const t = position()
  $('current').textContent = stamp(t)
  $('seek').value = t
  fill($('seek'))
  const i = pages.findLastIndex(p=>p.start <= t)
  const nav = neighbors(visible,i)
  $('previous').disabled = busy || nav.previous == null
  $('next').disabled = busy || nav.next == null
  if (detached && pages.length) {
    const slide = pages[Math.max(0,i)]
    if ($('poster').getAttribute('src') !== slide.src) $('poster').src = slide.src
  }
  const active = $('list').querySelector('.active')
  const next = $('page'+i)
  highlightCue(next,t)
  const locate = $('locate')
  locate.hidden = !pages.length
  locate.disabled = busy || i < 0
  const label = next ? tr('定位当前页','Find current slide') :
    i < 0 ? tr('尚未到达第一页','Before the first slide') :
    tr('清除筛选并定位当前页','Clear filters and find current slide')
  const number = (i < 0 ? '–' : i+1)+' / '+pages.length
  if ($('slideNumber').textContent !== number) $('slideNumber').textContent = number
  locate.ariaLabel = locate.title = label+' · '+number
  if (active !== next) {
    active?.classList.remove('active')
    active?.removeAttribute('aria-current')
    next?.classList.add('active')
    next?.setAttribute('aria-current','true')
    if (next && !video.paused && !$('list').matches(':hover,:focus-within') && !$('search').value) {
      const y = next.getBoundingClientRect().top - $('list').getBoundingClientRect().top
      if (y < 0 || y+next.offsetHeight > $('list').clientHeight) $('list').scrollTop += y
    }
  }
}
function jump(t) {
  if (detached) detached.position = Math.min(t,detached.video.duration)
  else video.currentTime = t
  updateTime()
}
function navigate(direction) {
  if (busy || cropping) return
  const current = pages.findLastIndex(p=>p.start <= position())
  const to = neighbors(visible,current)[direction]
  if (to == null) return
  jump(pages[to].start)
  revealSlide(to)
}
function revealSlide(index = pages.findLastIndex(p=>p.start <= position())) {
  const list = $('list'), row = $('page'+index)
  if (!row) return
  const y = row.getBoundingClientRect().top-list.getBoundingClientRect().top
  if (y < 0 || y+row.offsetHeight > list.clientHeight) list.scrollTop += y-10
}
$('previous').onclick = ()=>navigate('previous')
$('next').onclick = ()=>navigate('next')
$('locate').onclick = ()=>{
  if (!$('list').querySelector('.active')) clearSearch()
  const target = currentCue || $('list').querySelector('.active .thumb')
  if (target) {
    target.focus({preventScroll:true})
    target.scrollIntoView({block:'nearest'})
  }
}
$('rate').onchange = ()=>{
  video.defaultPlaybackRate = video.playbackRate = Number($('rate').value)
}
$('focus').onclick = ()=>{
  const value = document.body.classList.toggle('focused')
  $('focus').setAttribute('aria-pressed',String(value))
}
function togglePlay() {
  if (cropping || detached) return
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

// A shallow snapshot shares the JPEG strings and preserves the exact page
// boundaries. Invalidate it on note or star edits so Undo cannot discard them.
function rememberEdit(index) {
  previousEdit = {pages:pages.map(page=>({...page})),index}
  $('undo').hidden = false
}
function forgetEdit() {
  previousEdit = null
  $('undo').hidden = true
}
$('undo').onclick = ()=>{
  if (!previousEdit || busy) return
  if (previousEdit.track) {
    const track=previousEdit.track
    cues=track.cues
    subName=track.subName
    demoCaptions=track.demoCaptions
    if(demoCaptions)loadDemoCaptions()
    dirty=trackChanged=true
    forgetEdit()
    render()
    revealSlide()
    notice(tr('已撤销上一次字幕操作','Last caption edit undone'))
    return
  }
  const {pages:before,index} = previousEdit
  pages = before
  dirty = true
  forgetEdit()
  render()
  revealSlide(index)
  notice(tr('已撤销上一次课页操作','Last slide edit undone'))
}
function render() {
  $('sample').hidden = !!fileName
  $('name').textContent = title()
  $('name').title = title()
  const {duration,width,height} = recording()
  $('meta').textContent = [stamp(duration), width+' × '+height,
    cues.length + tr(' 条字幕',' captions')].join('   ·   ')
  $('end').textContent = stamp(duration)
  $('seek').max = duration || 1
  $('subName').textContent = subName || tr('可选，支持 SRT / VTT / BCC','Optional SRT / VTT / BCC')
  $('remove').hidden = !subName
  $('proofread').hidden = $('srt').hidden = !cues.length
  $('save').disabled = !pages.length || busy
  $('saveProject').disabled = !pages.length || busy
  $('starred').setAttribute('aria-pressed',String(onlyStarred))
  $('detached').hidden = !detached
  video.hidden = !!detached
  if (!detached) $('poster').removeAttribute('src')
  const ticks = document.createDocumentFragment()
  if (duration && pages.length <= 80) {
    for (const page of pages) {
      if (page.start <= 0 || page.start >= duration) continue
      const tick = make('i')
      tick.style.left = (page.start/duration*100)+'%'
      ticks.append(tick)
    }
  }
  $('ticks').replaceChildren(ticks)
  const q = $('search').value.trim().toLowerCase()
  const groups = groupCues(pages, cues)
  const result = document.createDocumentFragment()
  visible = []
  pages.forEach((p,i)=>{
    if (onlyStarred && !p.starred) return
    const lines = groups[i]
    if (q && ![p.note,stamp(p.start),...lines.map(c=>c.text)].some(s=>s.toLowerCase().includes(q))) return
    visible.push(i)
    result.append(pageRow(p,i,lines,q))
  })
  const count = result.childElementCount
  $('selection').hidden = !q && !onlyStarred
  $('selection').disabled = !count
  $('selection').querySelector('span').textContent = tr('Markdown ZIP · 仅 '+count+' 页','Markdown ZIP · '+count+' shown')
  $('selection').title = tr('仅导出筛选课页的 Markdown 和截图','Markdown and images for filtered slides only')
  $('count').textContent = q || onlyStarred ? count+' / '+pages.length : count
  if (!count) {
    let message = tr('没有匹配的课页','No matches')
    if (!pages.length) message = tr('点击「提取课页」自动识别换页，或手动截取当前帧。','Extract slides automatically or capture a frame.')
    else if (onlyStarred && !pages.some(p=>p.starred)) message = tr('还没有重点页。点课页上的星标，稍后集中复习。','Star a slide to find it here for review.')
    const empty = make('div','empty',message)
    if (pages.length) {
      const reset = make('button','small',tr('查看全部课页','Show all slides'))
      reset.onclick = clearSearch
      empty.append(reset)
    }
    result.append(empty)
  }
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
  const buttons = []
  rowCues.set(row,buttons)
  for (const {t,text} of lines) {
    const btn = make('button','cue')
    const line = make('span','',text)
    btn.append(line)
    buttons.push({t,button:btn})
    const pos = text.toLowerCase().indexOf(q)
    if (q && pos>=0) line.replaceChildren(text.slice(0,pos),make('mark','',text.slice(pos,pos+q.length)),text.slice(pos+q.length))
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
  const star = tool('star',tr('标记重点','Star slide'),()=>{
    forgetEdit()
    p.starred = !p.starred
    dirty = true
    star.setAttribute('aria-pressed',String(p.starred))
    if (onlyStarred) {
      const index = visible.indexOf(i)
      render()
      const buttons = $('list').querySelectorAll('.star')
      const target = buttons[Math.min(index,buttons.length-1)] || $('starred')
      target.focus()
    }
  })
  star.setAttribute('aria-pressed',String(!!p.starred))
  const pen = tool('note',tr('编辑笔记','Edit note'),()=>{
    note.hidden = !note.hidden
    if (!note.hidden) note.focus()
  })
  note.oninput = ()=>{
    forgetEdit()
    p.note = note.value
    dirty = true
    pen.classList.toggle('hasnote',!!p.note)
  }
  pen.classList.toggle('hasnote',!!p.note)
  const replace = tool('replace',tr('用当前帧替换图片，时间不变','Replace image with current frame, keeping time'),()=>{
    if (!canCapture()) return
    const src = imageFrom(video,region)
    rememberEdit(i)
    p.src = src
    p.at = video.currentTime
    img.src = p.src
    dirty = true
    notice(tr('已替换本页图片','Image replaced'))
  })
  replace.disabled = !!detached
  if (i) tool('merge',tr('并入上一页，保留文字','Merge into previous slide, keeping text'),()=>{
    rememberEdit(i)
    mergePage(pages,i)
    dirty = true
    render()
  })
  row.append(thumb,detail)
  return row
}
$('starred').onclick = ()=>{
  onlyStarred = !onlyStarred
  $('list').scrollTop = 0
  render()
}
$('search').oninput = ()=>{ $('list').scrollTop = 0; render() }
function canCapture() {
  if (detached) { notice(tr('请先关联原视频','Link the original video first')); return false }
  if (!busy && !cropping && !video.seeking && video.readyState >= 2) return true
  notice(tr('请完成框选并等待视频就绪','Finish cropping and wait for the video to load'))
  return false
}
$('snap').onclick = ()=>{
  if (!canCapture()) return
  video.pause()
  const src = imageFrom(video,region)
  rememberEdit(pages.findLastIndex(p=>p.start <= video.currentTime))
  putPage(pages,video.currentTime,src)
  dirty = true
  clearSearch()
  $('list').querySelector('.active')?.scrollIntoView({block:'nearest'})
  notice(tr('已截取当前帧','Frame captured'))
}
