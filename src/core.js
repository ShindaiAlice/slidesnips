'use strict'

// Timed text is always rendered as plain text, including in exported files.
function readCues(raw) {
  if (raw.trimStart().startsWith('{')) {
    let body
    try { body = JSON.parse(raw.trim()).body } catch { return [] }
    if (!Array.isArray(body)) return []
    return body
      .filter(c => Number.isFinite(c?.from) && c.from >= 0 && Number.isFinite(c.to) &&
        c.to > c.from && typeof c.content === 'string' && c.content.trim())
      .map(c => ({t:c.from, end:c.to, text:c.content.trim()}))
      .sort((a,b) => a.t - b.t)
  }
  const blocks = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split(/\n[ \t]*\n+/)
  const cues = []
  function seconds(stamp) {
    if (!/^(?:\d+:)?[0-5]?\d:[0-5]\d(?:[.,]\d{1,3})?$/.test(stamp)) return NaN
    return stamp.replace(',', '.').split(':').reduce((n, part) => 60 * n + Number(part), 0)
  }
  for (const block of blocks) {
    const lines = block.trim().split('\n')
    if (/^(NOTE|STYLE|REGION)(\s|$)/.test(lines[0])) continue
    const k = lines[0].includes('-->') ? 0 : 1
    const m = lines[k]?.match(/^(\S+)\s*-->\s*(\S+)/)
    if (!m) continue
    const t = seconds(m[1])
    const end = seconds(m[2])
    if (!Number.isFinite(end) || !(t < end)) continue
    const text = lines.slice(k + 1).join(' ')
      .replace(/<\/?(?:c|b|i|u|v|ruby|rt|lang)(?:[.\s][^>]*)?>|<\d[\d:.]+>/gi, '')
      .replace(/&(amp|lt|gt|nbsp);/g, (_, key) => ({amp:'&', lt:'<', gt:'>', nbsp:' '})[key])
      .replace(/\s+/g, ' ').trim()
    if (text) cues.push({t, end, text})
  }
  return cues.sort((a,b) => a.t - b.t)
}

function stamp(t) {
  const n = Math.floor(t)
  const two = x => String(x).padStart(2, '0')
  return (n >= 3600 ? two(Math.floor(n / 3600)) + ':' : '') + two(Math.floor(n / 60) % 60) + ':' + two(n % 60)
}

// A page owns the cues whose start times fall in its half-open time range.
// Recompute after every edit so merging or inserting pages cannot lose captions.
function groupCues(pages, cues) {
  const groups = pages.map(() => [])
  if (!pages.length) return groups
  let k = 0
  for (const cue of cues) {
    while (k+1 < pages.length && cue.t >= pages[k+1].start) k++
    groups[k].push(cue)
  }
  return groups
}

function mergePage(pages, index) {
  const prev = pages[index - 1], current = pages[index]
  if (!prev || !current) return
  prev.note = [prev.note, current.note].filter(Boolean).join('\n')
  if (current.starred) prev.starred = true
  pages.splice(index, 1)
}

function putPage(pages, time, src) {
  const near = pages.find(p => Math.abs(p.start - time) < 0.15)
  if (near) {
    near.src = src
    near.at = time
  } else {
    pages.push({start:time, at:time, src, note:''})
    pages.sort((a,b) => a.start - b.start)
  }
}

// Low-resolution color signatures preserve color-only changes as well as text.
function difference(a, b) {
  let changed = 0
  for (let i=0; i<a.length; i+=4) {
    const max = Math.max(Math.abs(a[i]-b[i]), Math.abs(a[i+1]-b[i+1]), Math.abs(a[i+2]-b[i+2]))
    if (max >= 48) changed++
  }
  return changed / (a.length / 4)
}

function findPages(samples, threshold) {
  const pages = []
  let anchor
  for (let i=0; i<samples.length; i++) {
    const {t, pixels} = samples[i]
    if (!anchor || difference(anchor, pixels) >= threshold) {
      const next = samples[i+1]
      // Skip a single flash or a frame halfway through a dissolve.
      if (anchor && next && difference(next.pixels, pixels) >= threshold &&
          (difference(anchor, next.pixels) < threshold ||
           difference(next.pixels, pixels) < difference(anchor, next.pixels) * 0.8)) continue
      anchor = pixels
      pages.push({start:t, at:t})
    } else {
      // Prefer the latest state of a gradually revealed slide.
      pages[pages.length-1].at = t
    }
  }
  return pages
}

// Refine only the detected cuts. The result is an estimate for hard cuts.
async function refineCut(before, after, sample) {
  let lo = before.t, hi = after.t
  while (hi - lo > 0.125) {
    const mid = (hi + lo) / 2
    const pixels = await sample(mid)
    if (difference(before.pixels,pixels) <= difference(after.pixels,pixels)) lo = mid
    else hi = mid
  }
  return hi
}

// Navigate the current results without changing the order of the source slides.
function neighbors(visible, current) {
  return {
    previous: visible.findLast(i => i < current),
    next: visible.find(i => i > current)
  }
}

if (typeof module !== 'undefined') {
  module.exports = {readCues, stamp, groupCues, mergePage, putPage, findPages, refineCut, neighbors}
}
