'use strict'

// ZIP uses stored entries. Recompressing JPEGs would add cost for little gain.
const Notes = (() => {
  const bytes = str => new TextEncoder().encode(str)
  const table=Uint32Array.from({length:256},(_,i)=>{
    for (let j=0;j<8;j++) i=(i>>>1)^((i&1)?0xedb88320:0)
    return i
  })
  function crc32(data) {
    let c=0xffffffff
    for (const v of data) c=(c>>>8)^table[(c^v)&255]
    return (c^0xffffffff)>>>0
  }
  function zip(files) {
    const contents=[],directory=[]
    let offset=0, size=0
    for (const [key,value] of Object.entries(files)) {
      const data=typeof value==='string'?bytes(value):value, name=bytes(key)
      if(offset+data.length+name.length+30>0xffffffff||name.length>65535) throw Error('ZIP too large')
      const checksum=crc32(data), local=new Uint8Array(30), entry=new Uint8Array(46)
      const h=new DataView(local.buffer), d=new DataView(entry.buffer)
      h.setUint32(0,0x04034b50,true)
      h.setUint16(4,20,true); h.setUint16(6,0x800,true)
      h.setUint16(12,33,true) // 1980-01-01
      h.setUint32(14,checksum,true)
      h.setUint32(18,data.length,true); h.setUint32(22,data.length,true)
      h.setUint16(26,name.length,true)
      d.setUint32(0,0x02014b50,true); d.setUint16(4,20,true)
      entry.set(local.subarray(4),6)
      d.setUint32(42,offset,true)
      contents.push(local,name,data)
      directory.push(entry,name)
      offset+=local.length+name.length+data.length
      size+=entry.length+name.length
    }
    if(directory.length/2>65535 || offset+size>0xffffffff) throw Error('ZIP too large')
    const end=new Uint8Array(22), e=new DataView(end.buffer)
    e.setUint32(0,0x06054b50,true)
    e.setUint16(8,directory.length/2,true); e.setUint16(10,directory.length/2,true)
    e.setUint32(12,size,true);e.setUint32(16,offset,true)
    return new Blob([...contents,...directory,end],{type:'application/zip'})
  }

  function plain(value) {
    // Keep caption and note text literal, including image syntax, wiki
    // embeds, HTML tags, block delimiters and Markdown links.
    return value.replace(/\r\n?/g,'\n').replace(/\0/g,'')
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/[\\`*_[\]{}|~^#$!]|[%=](?=[%=])/g,'\\$&')
      .replace(/^([ \t]*)([-+])(?=[-\s+]|$)/gm,'$1\\$2')
      .replace(/^([ \t]*\d+)([.)])(?=\s)/gm,'$1\\$2')
  }
  function jpeg(source) {
    const prefix='data:image/jpeg;base64,'
    if (!source.startsWith(prefix+'/9j/')) throw Error('Expected JPEG')
    const binary=atob(source.slice(prefix.length))
    const bytes=new Uint8Array(binary.length)
    for(let j=0;j<bytes.length;j++)bytes[j]=binary.charCodeAt(j)
    return bytes
  }
  function archive(title,pages,cues,en,indices=pages.map((p,i)=>i)) {
    if(!indices.length) throw Error('No slides')
    const lang=(zh,english)=>en?english:zh
    const core=typeof module!=='undefined'?require('./core.js'):{groupCues,stamp}
    // Group against the original timeline before choosing pages. Otherwise
    // captions on an omitted slide would leak into the previous selection.
    const groups=core.groupCues(pages,cues)
    const slug=Array.from(title.replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'')).slice(0,48).join('')
    const root='SlideSnips-'+(slug||'notes')+(indices.length<pages.length?'-selection':'')
    const files={},format=core.stamp
    const lines=['# '+plain(title.replace(/[\r\n]+/g,' ')),'']
    let last=-1
    for (const i of indices) {
      if (!Number.isSafeInteger(i)||i<=last||i>=pages.length) throw Error('Invalid slide order')
      last=i
      const page=pages[i],number=String(i+1).padStart(3,'0')
      const name='images/slide-'+number+'.jpg',label=lang('第 '+(i+1)+' 页','Slide '+(i+1))
      files[root+'/'+name]=jpeg(page.src)
      lines.push('## '+label+' · '+format(page.start)+(page.starred?' ★':''),'',
        '!['+label+']('+name+')','')
      if(page.note?.trim()) {
        lines.push('**'+lang('笔记','Notes')+'**','')
        for(const row of plain(page.note).split('\n'))lines.push('> '+row+'  ')
        lines.push('')
      }
      if(groups[i].length){
        lines.push('**'+lang('字幕','Captions')+'**','')
        for(const {t,text} of groups[i]){
          lines.push('- `'+format(t)+'` '+plain(text).replace(/\n/g,'  \n  '))
        }
        lines.push('')
      }
    }
    files[root+'/notes.md']=lines.join('\n')
    return {blob:zip(files),filename:root+'.zip'}
  }
  return {archive,plain}
})()
if (typeof module!=='undefined') module.exports=Notes
