# SlideSnips

[简体中文](README.md) · [Download the app](https://github.com/ShindaiAlice/slidesnips/releases/latest/download/SlideSnips.html) · [30-second demo (Chinese)](https://github.com/ShindaiAlice/slidesnips/releases/download/v0.1.0/SlideSnips-demo.mp4) · [Sample video](demo/colors.webm) · [Sample captions](demo/colors.en.srt)

**Remember the sentence but forgot the slide?** Drop in a lecture recording and its captions. Search for a phrase, see the slide and jump to the moment it was said. Save a searchable handout that works offline.

![A color theory video and five extracted slides with timestamped captions.](docs/preview-en.png)

## Try it in 15 seconds

1. [Download SlideSnips.html](https://github.com/ShindaiAlice/slidesnips/releases/latest/download/SlideSnips.html) and open it in desktop Edge or Chrome. Everything runs in that file. If you cloned the repository, open the root [index.html](index.html).
2. The built-in silent clip is 30 seconds long. Search for **background** and click the second line of slide 3 to jump to **00:15**. Click **EN** in the header if the interface is in Chinese.
3. Choose **Export → Offline HTML**. Open the saved handout without the app. The pictures and text are included. Choose **Link video** and pick [colors.webm](demo/colors.webm) to replay the example.

## Use your own recording

- Drop a local video and an optional UTF-8 caption file. You can also load captions after extraction. Supported formats include SRT, WebVTT and Bilibili BCC/JSON with a `body` array of `from`, `to` and `content` entries in seconds.
- **Crop area** excludes a webcam or sidebar from future captures. **Extract slides** samples every two seconds by default, compares low-resolution frames and refines the time of each detected cut. Adjusting only the threshold reuses the samples.
- Click a caption to seek. Pause and **Capture frame** to insert a missed slide. The pencil adds notes. The camera replaces the slide image. The arrow merges a slide into the preceding one with its text and notes. Captions follow their start times.
- Export includes all slides, even when a search is active. Save an HTML reader or choose **Print / Save PDF**. Save before closing or reloading the editor. The handout is read-only and the footage stays separate.

## Tuning

| Symptom | What to try |
| --- | --- |
| Similar text slides merge | Lower the change threshold from 2% to 1%. |
| Brief slides are missing | Set the interval to 0.5 seconds or capture a frame manually. |
| Webcam motion or animations cause duplicates | Crop to the deck, increase the threshold or merge pages. |
| You have no subtitles | Extract slides and search your own notes. No transcription or OCR is included. |
| Video fails to open | Use a browser-supported codec and a file with a finite duration. Try H.264 MP4 or VP9 WebM. |

Static screen shares work best. Camera motion, whiteboarding and transitions can confuse detection. Each automatic run accepts up to 6,000 samples and 350 detected slides. Images are capped at 1,920 pixels on the longest edge.

## Development

No sign-in, backend, models or runtime dependencies. Browser video decoding and Canvas handle the capture locally. A shared handout includes screenshots, captions and notes. Review those before sharing. To host the app, serve the root `index.html` as a static file.

Edit `src/`, then use Node.js 20 or later. No package installation is required.

```sh
node build.js
node --test
```

[How it works and testing](docs/development.md) · [MIT license](LICENSE)
