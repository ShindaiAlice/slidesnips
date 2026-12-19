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
  let onlyStarred = false
  function filter() {
    const query = id('filter').value.toLowerCase().trim()
    let matches = 0
    document.querySelectorAll('article').forEach(article => {
      article.hidden = (onlyStarred && !article.hasAttribute('data-starred')) ||
        !article.textContent.toLowerCase().includes(query)
      if (!article.hidden) matches++
    })
    id('empty').hidden = matches !== 0
    id('matches').textContent = matches + ' / ' + document.querySelectorAll('article').length
  }
  id('filter').oninput = filter
  id('starred').onclick = () => {
    onlyStarred = !onlyStarred
    id('starred').setAttribute('aria-pressed',String(onlyStarred))
    filter()
    window.scrollTo(0,0)
  }
  document.onkeydown = e => {
    if (e.key === '/' && !e.altKey && !e.ctrlKey && !e.metaKey && e.target !== id('filter')) {
      e.preventDefault()
      id('filter').select()
      id('filter').focus()
    }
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
*{box-sizing:border-box}[hidden]{display:none}
body{font:16px/1.7 "Segoe UI","Microsoft YaHei",sans-serif;margin:0 auto;max-width:890px;padding:0 4vw 4em;box-sizing:content-box;overflow-wrap:anywhere;color:#332d44;background:linear-gradient(118deg,#fff9ed,#f1ecfc) fixed}
.top,nav,header,article p{display:flex;gap:12px;align-items:baseline}
.top{align-items:center;justify-content:space-between;padding-top:27px;color:#65508e;font-size:14px}
.top strong{font:600 23px Georgia,serif;letter-spacing:-.5px}
h1{font:600 clamp(26px,4vw,41px)/1.25 Georgia,"Noto Serif SC","Songti SC",serif;margin:14px 0}
aside{position:sticky;top:0;z-index:1;padding:11px 0;background:#f5f1fbf7;border-bottom:1px solid #dfdaea}
nav{align-items:stretch;gap:9px}
video{width:100%;margin-top:10px;max-height:34vh;background:#201b2b;border-radius:10px}
input,button{border:1px solid #dcd3ed;border-radius:9px;font:inherit;color:inherit}
input{flex:1;min-width:0;padding:7px 12px;font-size:15px;background:white}
button{cursor:pointer;font-size:14px;background:#f4f0fc;color:#5b418e;padding:5px 10px;font-variant-numeric:tabular-nums;white-space:nowrap;font-weight:600}
button:hover{background:#e7dafa}button:focus-visible,input:focus-visible{outline:3px solid #7654ae;outline-offset:2px}
#attach{color:#fff;background:#604399;border-color:#604399}
#starred[aria-pressed=true],.star{background:#fff1ce;color:#805118;border-color:#e7c38b}
article{margin-top:18px;padding:20px 24px 15px;background:white;border:1px solid #e1dbee;border-radius:16px;box-shadow:0 4px 18px #34234708}
header{color:#514666;font-size:14px;margin-bottom:13px;align-items:center}
header b{color:#594181}
header button{margin-left:auto}
.star{border-radius:7px;padding:3px 9px;font-size:13px}
img{display:block;width:100%;max-height:69vh;object-fit:contain;border-radius:9px}
p{margin:12px 0}p button{flex:none}
section{white-space:pre-wrap;border-left:3px solid #dba451;background:#fffaef;padding:10px 14px;margin:16px 0}
@media(max-width:580px){
  nav{gap:6px;flex-wrap:wrap}nav input{flex-basis:100%;width:100%}nav button{flex:auto}
  article{padding:12px 10px}header{gap:7px;font-size:13px}
  button,p{font-size:14px}p button{font-size:12px;padding:4px 6px}
  .top{padding-top:16px}
}
@page{size:A4;margin:13mm}
@media print{
  body{background:white;max-width:none;padding:0;font-size:11pt}
  h1{font-size:17pt;margin:0;break-after:avoid}
  .top,aside,#empty{display:none}
  article,article[hidden]{display:block;break-inside:avoid;margin-top:3mm;padding:0 0 3mm;border:0;border-bottom:1px solid #ccc;box-shadow:none;border-radius:0}
  header{break-after:avoid;margin:0 0 2mm}
  img{max-height:92mm;break-after:avoid;object-position:left;border-radius:0}
  button{padding:0;background:none;font-size:10pt;border:none}
  article p{display:block;margin:1mm 0;break-inside:avoid}p button{margin-right:3mm}
  section{padding:1mm 3mm;margin:2mm 0}
}
</style>
<div class="top"><strong>SlideSnips</strong><span id="matches" role="status">${pages.length} / ${pages.length}</span></div>
<h1>${escapeText(title)}</h1>
<aside><nav><input type="search" id="filter" placeholder="${tr('搜索字幕或笔记','Search captions or notes')}" aria-label="${tr('搜索字幕或笔记','Search captions or notes')}" aria-keyshortcuts="/">
<input hidden type="file" accept="video/*" id="source">
<button id="starred" aria-pressed="false"${pages.some(p=>p.starred)?'':' hidden'}>★ ${tr('重点','Starred')}</button>
<button id="attach">${tr('关联原视频','Link video')}</button><button id="pdf">${tr('打印','Print')}</button></nav>
<video id="player" controls playsinline hidden></video></aside>
<main>
<p id="empty" hidden>${tr('没有匹配的课页','No matching slides')}</p>
${pages.map((page,i)=>`<article${page.starred?' data-starred':''}>
<header><b>SlideSnips</b> ${i+1} / ${pages.length} ${page.starred?`<span class="star">★ ${tr('重点','Starred')}</span>`:''} ${at(page.start)}</header>
<img alt="${tr('课页','Slide')} ${i+1}" src="${page.src}">
${page.note ? `<section>${escapeText(page.note)}</section>` : ''}
${groups[i].map(c=>`<p>${at(c.t)} ${escapeText(c.text)}</p>`).join('\n')}
</article>`).join('\n')}
</main>
<script>(${setupReader.toString()})()<\/script></html>`
}
