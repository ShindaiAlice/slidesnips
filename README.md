# SlideSnips · 课页

[在线试用](https://shindaialice.github.io/slidesnips/?lang=zh) · [下载离线版](https://github.com/ShindaiAlice/slidesnips/releases/latest/download/SlideSnips.html) · [53 秒操作演示](https://github.com/ShindaiAlice/slidesnips/releases/download/v0.5.0/SlideSnips-demo.mp4) · [示例进度](https://github.com/ShindaiAlice/slidesnips/releases/download/v0.5.0/color.slidesnips.json) · [English](README.en.md)

**记得老师说过一句话，忘了在哪一页？** 把本地录像和字幕拖进 SlideSnips，搜原话、看课件、点回讲解那一秒。导出的图文讲义离线也能搜。

[![教室主题的课页编辑器，左边是播放器，右边是五张课件和十条可跳转字幕。](docs/preview.png)](https://shindaialice.github.io/slidesnips/?lang=zh)

## 先试 15 秒

1. 用桌面版 Edge 或 Chrome 打开[在线编辑器](https://shindaialice.github.io/slidesnips/?lang=zh)。如需离线使用，下载 [SlideSnips.html](https://github.com/ShindaiAlice/slidesnips/releases/latest/download/SlideSnips.html) 后双击打开。也可以直接打开源码根目录的 [index.html](index.html)。
2. 内置示例是 30 秒的无声录屏。搜 **背景**，会找到第 3 页。点第二句字幕，播放器跳到 **00:15**。界面若为英文，可点右上角的「中文」切换。
3. 点这页的星标和铅笔，加一条笔记。点 **重点** 只看标过星的课页，或点页头的 **专注模式** 收起插画。
4. 点击播放键右边的 **3 / 5**，回到第 3 页正在讲的那句字幕。播放器会标出刚刚开始的字幕。如果筛选隐藏了当前页，点击页码会清除筛选。

## 字幕慢了半秒，怎么修

试试[这份晚了半秒的示例字幕](https://github.com/ShindaiAlice/slidesnips/releases/download/v0.5.0/color-delayed.srt)。在内置示例下方点「导入字幕」，选中该文件，再搜「背景」。

1. 点这句字幕，在视频下方选 **校对字幕**。第 6 句中故意留了一个错字，把「影向」改成「影响」。可以用左右按钮换句，也能直接输入字幕序号。
2. 点 **−0.5** 让所有字幕提前半秒。本句会回到 15.000 秒。如果不知道偏移量，先把视频停在一句话的起点，再进入校对，选中那句并点「本句对齐到播放位置」。
3. **下载 SRT** 可以先保存校正稿。[对照结果](https://github.com/ShindaiAlice/slidesnips/releases/download/v0.5.0/color-revised.srt)会保留原来的重叠与时长。点 **应用校正** 后，字幕按新时间重新归页。可在下一次编辑前点「撤销」。
4. 在导出菜单里也能下载 **全课字幕 · SRT**。即使正在搜索或筛选重点，该文件也包含全部字幕。保存进度可以保留校正结果。

偏移作用于整条字幕轨，支持毫秒。开始早于零秒的句子会从零秒开始。完全移到零秒之前的句子需勾选确认才会跳过，晚于片尾的句子会保留。旧进度若没有结束时间，SRT 会按下一句开始时间估算，最长 3 秒。字幕以纯文本保存，样式与位置标签不会保留。

[查看校对界面](docs/captions.png)

## 把课页放进 Markdown 笔记库

下载[整课笔记](https://github.com/ShindaiAlice/slidesnips/releases/download/v0.5.0/color-markdown.zip)或[仅重点页](https://github.com/ShindaiAlice/slidesnips/releases/download/v0.5.0/color-selected.zip)试读。解压后把整个课程文件夹复制到 Obsidian 库，或用 Markdown 阅读器打开 `notes.md`。让 `images` 文件夹与笔记留在一起，截图就能跟着笔记走。

搜索关键词或打开「重点」后，导出菜单里既能选 **Markdown ZIP · 全部**，也能选 **仅当前筛选出的页数**。只导出第 3 页时，会保留原页码、这页所有字幕和笔记。压缩包不含视频、搜索词和编辑设置。

## 保存进度或分享讲义

| 想做什么 | 操作 | 得到的文件 |
| --- | --- | --- |
| 下次接着编 | 编辑进度 → 保存进度 | `.slidesnips.json`，包含文件名、课页截图、字幕、笔记、星标、播放位置、倍速和提取设置 |
| 发给同学阅读 | 导出讲义 → 离线 HTML 讲义 | 可搜索、筛选重点的阅读版，关联原视频后高亮当前时间戳 |
| 放进 Markdown 笔记库 | 导出讲义 → Markdown ZIP | `notes.md` 和相对路径引用的 JPEG 截图，保留时间戳、笔记和星标 |
| 纸上复习 | 导出讲义 → 打印 / 另存 PDF | 按顺序排版的全部课页、字幕、星标和笔记 |

下次打开 **编辑进度 → 打开进度**，或拖入上次保存的文件，便能继续改笔记、合并课页和导出。进度和讲义都不含原视频。回放、截帧或重新提取需要点 **关联原视频**，也可以把进度文件和录像一起拖入编辑器。编辑器会核对分辨率和时长，同规格的录像仍需自行核对内容。内置示例可直接恢复播放。

进度、HTML 和打印始终包含所有课页。**关闭网页前请手动保存并确认下载成功**。进度文件含课程内容和原文件名，分享时请检查截图、字幕和笔记。

[下载可编辑的示例进度](https://github.com/ShindaiAlice/slidesnips/releases/download/v0.5.0/color.slidesnips.json) · [下载示例讲义](https://github.com/ShindaiAlice/slidesnips/releases/download/v0.5.0/color-handout.html) · [示例录像](demo/colors.webm) · [示例字幕](demo/colors.srt)

## 快速复习

- 按 `/` 搜索字幕、笔记或时间。播放键两侧的箭头和键盘 `←` `→` 在当前筛选结果之间翻页。
- 播放器支持 0.5 到 2 倍速。编辑笔记时方向键仍可移动光标。
- 手动截帧、替换图片或合并页后，可在下一次编辑前点 **撤销**，或在输入框外按 `Ctrl+Z` / `⌘Z`。仅保留上一次操作。合并会把字幕、笔记和星标留在前一页。

## 整理自己的视频

- **打开视频** 可同时选择一个本地视频和一个 UTF-8 字幕文件，也可以直接拖入。支持 SRT、WebVTT 和 B 站 BCC/JSON（`body` 数组含 `from`、`to`、`content`，时间单位为秒）。字幕可在提取后导入。
- **框选区域** 可排除讲师摄像头或边栏，框选结果会用于接下来提取和手动截取的画面。
- **提取课页** 默认每 2 秒取样。稳定画面变化达到 2% 时尝试分出新页，再在相邻采样点之间细查切换时间。只调整阈值后再次提取会复用已采的低分辨率画面。
- **修页** 时，漏页就暂停并截取当前帧。点铅笔写笔记，相机替换本页图片，弯箭头把本页文字和笔记并到上一页。每句字幕按起始时间归页。

## 哪些情况要调整

| 现象 | 处理办法 |
| --- | --- |
| 白底文字页被合并 | 降低换页阈值，例如 1%。 |
| 短暂出现的页没截到 | 把间隔调到 0.5 秒，或手动补截。 |
| 摄像头、弹幕或动画产生许多相似页 | 框选静态区域，提高阈值，或合并多余课页。 |
| 没有字幕 | 仍能提取课件、搜索自己的笔记。工具不含语音识别和图片文字识别。 |
| 无法打开视频 | 确认浏览器能播放该编码且视频有有效时长。可尝试 H.264 MP4 或 VP9 WebM。 |

适合以静态幻灯片为主的录屏。镜头移动、淡入淡出与密集板书会干扰检测。每次自动提取最多 6,000 个采样点、350 个检测页，截图长边最高 1,920 像素。使用时间较长的录像时可以增大采样间隔。

## 本地运行与开发

没有账号、后端、模型或运行时依赖。页面内使用浏览器视频解码和 Canvas 取帧，文件留在本机。导出的讲义包含可见内容，分享前请确认适合公开。把根目录 `index.html` 放到静态站点也能运行。

直接修改 `src/`。使用 Node.js 20 或更高版本，无需安装包。

```sh
node build.js
node --test
```

[测试和工作原理](docs/development.md) · [代码许可 MIT](LICENSE) · [插画说明](docs/ARTWORK.md)
