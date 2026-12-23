const fs = require('node:fs')
const read = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g,'\n')
const files = {
  license: read('LICENSE'),
  credits: read('docs/ARTWORK.md'),
  emblem: fs.readFileSync('assets/mark.svg').toString('base64'),
  classroom: fs.readFileSync('assets/classroom.webp').toString('base64'),
  css: read('src/style.css'),
  js: ['core','project','reader','markdown','captions','view','detect','review','app'].map(name => read('src/' + name + '.js')).join('\n'),
  video: fs.readFileSync('demo/colors.webm').toString('base64'),
  srt: read('demo/colors.srt'),
  english: read('demo/colors.en.srt')
}
const html = read('src/index.html').replace(/@@(\w+)@@/g, (_, key) => {
  if (!Object.hasOwn(files,key)) throw Error('Missing asset: '+key)
  return files[key]
})
fs.writeFileSync('index.html', html)
