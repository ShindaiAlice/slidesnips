'use strict'

// Normalized coordinates refer to the video itself, excluding letterboxing.
function bounds() {
  const box = video.getBoundingClientRect()
  const scale = Math.min(box.width / video.videoWidth, box.height / video.videoHeight)
  const w = video.videoWidth * scale, h = video.videoHeight * scale
  return {w,h,x:(box.width-w)/2, y:(box.height-h)/2, box}
}
function drawRegion(r = region) {
  const mask = $('mask')
  mask.hidden = !r || !!detached
  if (mask.hidden) return
  const {x,y,w,h} = bounds()
  Object.assign(mask.style, {
    left:(x+r.x*w)+'px', top:(y+r.y*h)+'px', width:r.w*w+'px', height:r.h*h+'px'
  })
}
function cropMode(value) {
  cropping = value
  $('cropTip').hidden = !value
  $('screen').classList.toggle('cropping', value)
  $('crop').setAttribute('aria-pressed', String(value))
  $('reset').hidden = !region
  $('scan').disabled = value || busy
  if (value) video.pause()
  drawRegion()
}
function pointer(e) {
  const {x,y,w,h,box} = bounds()
  const clamp = n => Math.max(0, Math.min(1,n))
  return {x:clamp((e.clientX - box.left - x) / w), y:clamp((e.clientY - box.top - y) / h)}
}
let first = null
function selection(e) {
  const p = pointer(e)
  return {x:Math.min(p.x,first.x), y:Math.min(p.y,first.y),
    w:Math.abs(p.x-first.x), h:Math.abs(p.y-first.y)}
}
$('screen').onpointerdown = e=>{
  if (!e.isPrimary || e.button !== 0 || !cropping) return
  $('screen').setPointerCapture(e.pointerId)
  first = pointer(e)
}
$('screen').onpointermove = e=>{
  if (first && cropping && e.isPrimary) drawRegion(selection(e))
}
$('screen').onpointerup = e=>{
  if (!e.isPrimary || e.button !== 0 || document.fullscreenElement) return
  if (!cropping) {togglePlay(); return}
  if (!first) return
  const r = selection(e)
  first = null
  if (r.w < 0.05 || r.h < 0.05) {
    drawRegion()
    notice(tr('区域太小，请重新框选','Select a larger area'))
    return
  }
  region = r
  cropMode(false)
  notice(tr('已框选，将用于下次提取或截图','Crop set for future extractions and captures'))
}
$('screen').onpointercancel = ()=>{first = null; drawRegion()}
$('crop').onclick = ()=>cropMode(!cropping)
$('reset').onclick = ()=>{region = null; cropMode(false)}
new ResizeObserver(()=>drawRegion()).observe(video)

function rect(media, part) {
  const {x,y,w,h} = part || {x:0, y:0, w:1, h:1}
  return [x*media.videoWidth, y*media.videoHeight, w*media.videoWidth, h*media.videoHeight]
}
function imageFrom(media, part) {
  const area = rect(media, part)
  const scale = Math.min(1,1920 / Math.max(area[2],area[3]))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1,Math.round(area[2]*scale))
  canvas.height = Math.max(1,Math.round(area[3]*scale))
  canvas.getContext('2d').drawImage(media,...area,0,0,canvas.width,canvas.height)
  return canvas.toDataURL('image/jpeg',0.9)
}

function waitFor(media, event, signal) {
  return new Promise((resolve,reject)=>{
    const timeout = setTimeout(fail, 20000)
    function clean() {
      clearTimeout(timeout)
      media.removeEventListener(event, done)
      media.removeEventListener('error', fail)
      signal.removeEventListener('abort', fail)
    }
    function done() { clean(); resolve() }
    function fail() {
      clean()
      reject(signal.reason || Error(tr('无法解码视频，请尝试浏览器支持的 MP4 或 WebM。',
        'Cannot decode this file. Try an MP4 or WebM supported by your browser.')))
    }
    media.addEventListener(event, done)
    media.addEventListener('error', fail)
    signal.addEventListener('abort', fail)
    if (signal.aborted || media.error) fail()
  })
}

async function prepare(media,url,signal) {
  media.preload = 'auto'
  media.src = url
  await waitFor(media,'loadeddata',signal)
  if (!Number.isFinite(media.duration) || media.duration <= 0 || !media.videoWidth) {
    throw Error(tr('请使用有明确时长和画面的本地视频。','Choose a video file with a known duration.'))
  }
}
async function seekFrame(media,t,signal) {
  signal.throwIfAborted()
  if (media.currentTime === t && !media.seeking && media.readyState >= 2) return
  media.currentTime = t
  await waitFor(media,'seeked',signal)
}
function release(media) {
  media.removeAttribute('src')
  media.load()
}

let sampleCache

async function detect(signal) {
  const step = Number($('step').value)
  const threshold = Number($('threshold').value)/100
  const part = region
  const n = Math.ceil(video.duration / step)
  if (n > 6000) throw Error(tr('采样点超过 6000 个，请增大采样间隔。','More than 6,000 samples. Increase the interval.'))
  const media = document.createElement('video')
  const progress = (value, msg)=>{
    $('status').textContent = msg+' '+Math.floor(value)+'%'
    document.querySelector('progress').value = value
  }
  try {
    await prepare(media,video.src,signal)
    const small = document.createElement('canvas')
    small.width = 96
    small.height = 54
    const ctx = small.getContext('2d',{willReadFrequently:true})
    const area = rect(media,part)
    async function sample(t) {
      await seekFrame(media,t,signal)
      ctx.drawImage(media,...area,0,0,96,54)
      return ctx.getImageData(0,0,96,54).data
    }
    const key = JSON.stringify([step,part])
    if (sampleCache?.key !== key) {
      sampleCache = null
      const samples = []
      for (let i=0; i<n; i++) {
        const t = i*step
        samples.push({t,pixels:await sample(t)})
        progress(70*(i+1)/n,tr('检测中','Scanning'))
      }
      sampleCache = {key,samples}
    }
    const result = findPages(sampleCache.samples,threshold)
    if (result.length > 350) throw Error(tr(
      '超过 350 页，请提高换页阈值或框选静态课件区域。',
      'More than 350 slides. Raise the threshold or crop to the slides.'))
    for (const [i,p] of result.entries()) {
      const k = p.start / step
      if (k > 0) {
        p.start = await refineCut(sampleCache.samples[k-1],sampleCache.samples[k],sample)
      }
      await seekFrame(media,p.at,signal)
      p.src = imageFrom(media,part)
      p.note = ''
      progress(70+30*(i+1)/result.length,tr('截图中','Capturing'))
    }
    return result
  } finally {
    release(media)
  }
}
