'use strict'

// A project is data only. No external URLs, filenames as paths, or markup are
// used to reconstruct the editor. Return fresh records with the allowed keys.
function readProject(raw) {
  const p = JSON.parse(raw)
  function check(ok) { if (!ok) throw Error('Invalid SlideSnips project') }
  const time = t => Number.isFinite(t) && t >= 0
  const dimension = n => Number.isSafeInteger(n) && n > 0
  const name = s => typeof s === 'string' && !/[\\/\x00]/.test(s)
  check(p?.format === 'SlideSnips' && p.version === 1)
  const {video,position,rate,step,threshold,crop,captionName} = p
  check(video && name(video.name) && name(captionName))
  const {duration,width,height} = video
  check(time(duration) && duration > 0 && dimension(width) && dimension(height))
  check(time(position) && position <= duration && [0.5,0.75,1,1.25,1.5,1.75,2].includes(rate))
  check([0.5,1,2,4,8].includes(step) && Number.isInteger(threshold*2) &&
    typeof threshold === 'number' && threshold >= 0.5 && threshold <= 12)
  let region = null
  if (crop !== null) {
    const {x,y,w,h} = crop
    check([x,y,w,h].every(time) && w > 0 && h > 0 && x+w <= 1.000001 && y+h <= 1.000001)
    region = {x,y,w,h}
  }
  check(Array.isArray(p.pages) && p.pages.length && Array.isArray(p.cues))
  let last = -1
  const pages = p.pages.map(({start,at,note,starred,src}) => {
    check(time(start) && start > last && start <= duration && time(at) && at <= duration)
    check(typeof note === 'string' && (starred == null || typeof starred === 'boolean'))
    check(typeof src === 'string' && src.startsWith('data:image/jpeg;base64,/9j/') &&
      !/[^A-Za-z0-9+/=]/.test(src.slice('data:image/jpeg;base64,'.length)))
    last = start
    return {start,at,note,starred:!!starred,src}
  })
  last = -1
  const cues = p.cues.map(({t,end,text}) => {
    check(time(t) && t >= last && typeof text === 'string')
    check(end === undefined || (time(end) && end > t))
    last = t
    return end === undefined ? {t,text} : {t,end,text}
  })
  return {video:{name:video.name,duration,width,height},position,rate,step,threshold,
    crop:region,captionName,pages,cues}
}

// Browsers can report slightly different durations for the same container.
function sameRecording(info, media) {
  return info.width === media.videoWidth && info.height === media.videoHeight &&
    Math.abs(info.duration-media.duration) <= 0.25
}

if (typeof module !== 'undefined') module.exports = {readProject, sameRecording}
