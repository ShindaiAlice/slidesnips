'use strict'

function escapeText(s) {
  return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
}

// This function is copied into the handout. Keep it free of editor dependencies.
function setupReader() {
  const id = s => document.getElementById(s)
  const player = id('player')
  let fileURL
  let target = 0
  id('filter').oninput = e => {
    const query = e.target.value.toLowerCase().trim()
    let matches = 0
    document.querySelectorAll('article').forEach(article => {
      article.hidden = !article.textContent.toLowerCase().includes(query)
      if (!article.hidden) matches++
    })
    id('empty').hidden = matches !== 0
  }
  id('attach').onclick = () => id('source').click()
  id('source').onchange = e => {
    const file = e.target.files[0]
    if (!file) return
    if (fileURL) URL.revokeObjectURL(fileURL)
    player.src = fileURL = URL.createObjectURL(file)
    player.hidden = false
    e.target.value = ''
  }
  player.onloadedmetadata = () => { player.currentTime = target }
  player.onerror = () => {
    player.hidden = true
    if (fileURL) URL.revokeObjectURL(fileURL)
    fileURL = null
    alert(document.documentElement.lang === 'en' ? 'Cannot play this file.' : '无法播放这个文件。')
  }
  document.onclick = e => {
    const btn = e.target.closest('[data-t]')
    if (!btn) return
    target = +btn.dataset.t
    if (!fileURL) id('source').click()
    else player.currentTime = target
  }
  id('pdf').onclick = () => window.print()
}

function handout(title, pages, cues, en) {
  const tr = (zh,eng) => en ? eng : zh
  const groups = groupCues(pages, cues)
  const at = t => `<button data-t="${t}">${stamp(t)}</button>`
  return `<!doctype html><html lang="${tr('zh-CN','en')}"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; media-src blob:; img-src data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
<title>${escapeText(title)} · SlideSnips</title>
<style>
*{box-sizing:border-box}[hidden]{display:none}body{font:16px/1.65 system-ui,"Microsoft YaHei",sans-serif;color:#1c2435;margin:0 auto;max-width:850px;padding:0 5vw 4em;box-sizing:content-box;overflow-wrap:anywhere}
aside{position:sticky;top:0;padding:12px 0;background:white;border-bottom:1px solid #ddd}
nav,header,article p{display:flex;gap:12px;align-items:baseline}nav{align-items:stretch}
video{width:100%;margin-top:8px;max-height:30vh;background:black}input{flex:1;min-width:0;border-radius:7px;padding:8px;border:1px solid #ccc}
button{cursor:pointer;font:inherit;font-size:14px;background:#ecf1ff;border:0;color:#294cd9;border-radius:6px;padding:4px 9px;font-variant-numeric:tabular-nums;white-space:nowrap}
article{margin-top:26px;padding-bottom:20px;border-bottom:1px solid #ddd}
header{color:#5c677b;font-size:14px;margin-bottom:12px}b{margin-right:auto;color:#284ada}
img{display:block;width:100%;max-height:70vh;object-fit:contain}p{margin:12px 0}p button{flex:none}section{white-space:pre-wrap;border-left:3px solid #dda400;background:#fff9e8;padding:12px;margin:16px 0}
@media(max-width:480px){nav{gap:5px}input{width:60px}h1{font-size:24px}}
@page{size:A4;margin:13mm}
@media print{body{max-width:none;padding:0;font-size:11pt}h1{font-size:17pt;margin:0;break-after:avoid}aside,#empty{display:none}
article,article[hidden]{display:block;break-inside:avoid;margin-top:3mm;padding-bottom:3mm}header{break-after:avoid;margin:0 0 2mm}
img{max-height:92mm;break-after:avoid;object-position:left}button{padding:0;background:none;font-size:10pt}
article p{display:block;margin:1mm 0;break-inside:avoid}p button{margin-right:3mm}section{padding:1mm 3mm;margin:2mm 0}}
</style>
<h1>${escapeText(title)}</h1>
<aside><nav><input type="search" id="filter" placeholder="${tr('搜索字幕或笔记','Search captions or notes')}">
<input hidden type="file" accept="video/*" id="source">
<button id="attach">${tr('关联原视频','Link video')}</button><button id="pdf">${tr('打印','Print')}</button></nav>
<video id="player" controls playsinline hidden></video></aside>
<p id="empty" hidden>${tr('没有匹配的课页','No matching slides')}</p>
${pages.map((page,i)=>`<article>
<header><b>SlideSnips</b> ${i+1} / ${pages.length} ${at(page.start)}</header>
<img alt="${i+1}" src="${page.src}">
${page.note ? `<section>${escapeText(page.note)}</section>` : ''}
${groups[i].map(c=>`<p>${at(c.t)} ${escapeText(c.text)}</p>`).join('\n')}
</article>`).join('\n')}
<script>(${setupReader.toString()})()<\/script></html>`
}
