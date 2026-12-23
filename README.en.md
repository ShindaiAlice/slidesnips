# SlideSnips

[Open the editor](https://shindaialice.github.io/slidesnips/?lang=en) · [Download the app](https://github.com/ShindaiAlice/slidesnips/releases/latest/download/SlideSnips.html) · [53-second walkthrough (Chinese)](https://github.com/ShindaiAlice/slidesnips/releases/download/v0.5.0/SlideSnips-demo.mp4) · [Sample project](https://github.com/ShindaiAlice/slidesnips/releases/download/v0.5.0/color.en.slidesnips.json) · [简体中文](README.md)

**Remember the sentence but forgot the slide?** Drop in a lecture recording and its captions. Search for a phrase, see the slide and jump to the moment it was said. Save a searchable handout that works offline.

[![A color theory video and five extracted slides with timestamped captions.](docs/preview-en.png)](https://shindaialice.github.io/slidesnips/?lang=en)

## Try it in 15 seconds

1. [Open the editor](https://shindaialice.github.io/slidesnips/?lang=en) in desktop Edge or Chrome. For offline use, download [SlideSnips.html](https://github.com/ShindaiAlice/slidesnips/releases/latest/download/SlideSnips.html) or open [index.html](index.html) from the repo.
2. The built-in silent clip is 30 seconds long. Search for **background** and click the second line of slide 3 to jump to **00:15**. Click **EN** in the header if the interface is in Chinese.
3. Star the slide and click the pencil to add a note. **Starred** shows just the slides you marked. **Focus** hides the illustration.
4. Click **3 / 5** beside the playback controls to return to the current slide and its most recent caption. Playback highlights each caption as it starts. If the current slide is hidden, clicking the page number clears the filters.

## Fix a caption delay

Open the demo and load [these subtitles](https://github.com/ShindaiAlice/slidesnips/releases/download/v0.5.0/color-delayed.en.srt) from **Load captions** below the video. They are half a second late. Click the line about the background, choose **Edit captions** and press **−0.5**. The sixth line should now start at exactly 15 seconds.

- For an unknown delay, pause the recording where a phrase starts. Open the editor, select that line and match it to the playhead. This shifts the entire track. Change the wording of individual lines with the arrows or line number.
- **Save SRT** downloads the draft without changing the lesson. [Check the corrected example](https://github.com/ShindaiAlice/slidesnips/releases/download/v0.5.0/color-revised.en.srt). **Apply edits** regroups captions under the slides and supports one-step undo. Save the project to keep edits.
- The Export menu always downloads the entire caption track, even with a search or star filter. SRT output is plain text. Positioning and styles are discarded.
- Starts below zero are clipped. Lines entirely before zero require explicit approval to omit. Lines after the recording are retained. For older projects that only contain starts, SRT uses the next later start or up to three seconds.

[Caption editor screenshot](docs/captions-en.png)

## Bring slides into a Markdown notebook

Try [the full example](https://github.com/ShindaiAlice/slidesnips/releases/download/v0.5.0/color-markdown.en.zip) or [just the starred slide](https://github.com/ShindaiAlice/slidesnips/releases/download/v0.5.0/color-selected.en.zip). Unzip the folder and copy it into your vault or open `notes.md` in a Markdown viewer. Keep the `images` folder beside it.

Search for a phrase or turn on the star filter. The Export menu offers both **Markdown ZIP · All** and the number of slides currently shown. A filtered ZIP preserves the original slide numbers and includes every caption on those slides. The video, search terms and editing settings stay out of the archive.

## Save your work

| Goal | Action | File |
| --- | --- | --- |
| Keep editing later | Project → Save project | A `.slidesnips.json` file with filenames, images, captions, notes, stars, playback position, speed and detection settings |
| Share a handout | Export → Offline HTML | A standalone reader with search, starred slides and optional playback |
| Use a Markdown notebook | Export → Markdown ZIP | A folder with `notes.md`, relative JPEG links, timestamps, notes and stars |
| Print a copy | Export → Print / Save PDF | Every slide with captions, notes and stars |

Choose **Project → Open project** or drop the saved file into the editor. You can edit notes, merge slides and export without the recording. To play, capture or scan again, choose **Link original video**. You can also drop a project and its video together. The editor checks duration and resolution. Different recordings can share both, so check the content. The bundled demo reconnects automatically.

Save manually and check the download before closing the tab. Projects, HTML and print always include all slides. The video stays separate. Check filenames and lesson contents before sharing a project.

[Sample project](https://github.com/ShindaiAlice/slidesnips/releases/download/v0.5.0/color.en.slidesnips.json) · [Sample handout](https://github.com/ShindaiAlice/slidesnips/releases/download/v0.5.0/color-handout.en.html) · [Sample video](demo/colors.webm) · [Sample captions](demo/colors.en.srt)

## Review faster

- Press `/` to search captions, notes or a timestamp. The previous and next buttons or `←` and `→` move through the visible results.
- Choose a playback speed from 0.5× to 2×. The arrow keys still move the cursor while editing text.
- After capturing, replacing or merging, choose **Undo** or press `Ctrl+Z` / `⌘Z` outside a text field. You can undo the most recent slide operation until the next edit. Merges retain the notes, captions and stars.

## Use your own recording

- Drop a local video and an optional UTF-8 caption file. You can also load captions after extraction. Supported formats include SRT, WebVTT and Bilibili BCC/JSON with a `body` array of `from`, `to` and `content` entries in seconds.
- **Crop area** excludes a webcam or sidebar from future captures. **Extract slides** samples every two seconds by default, compares low-resolution frames and refines the time of each detected cut. Adjusting only the threshold reuses the samples.
- Click a caption to seek. Pause and **Capture frame** to insert a missed slide. The pencil adds notes. The camera replaces the slide image. The arrow merges a slide into the preceding one with its text and notes. Captions follow their start times.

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

[How it works and testing](docs/development.md) · [MIT license for the code](LICENSE) · [Artwork](docs/ARTWORK.md)
