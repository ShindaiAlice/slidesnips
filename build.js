const fs = require('node:fs')
const read = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g,'\n')
const files = {
  license: read('LICENSE'),
  css: read('src/style.css'),
  js: ['core','reader','view','detect','app'].map(name => read('src/' + name + '.js')).join('\n'),
  video: fs.readFileSync('demo/colors.webm').toString('base64'),
  srt: read('demo/colors.srt'),
  english: read('demo/colors.en.srt')
}
const html = read('src/index.html').replace(/@@(\w+)@@/g, (_, key) => files[key])
fs.writeFileSync('index.html', html)
