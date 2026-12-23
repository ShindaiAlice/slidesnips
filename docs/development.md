# Working on SlideSnips

Edit `src/` and keep the generated `index.html` in sync so a visitor can download one file from GitHub. Use Node.js 20 or newer at the repository root.

```sh
node build.js
node --test
```

The build inlines the scripts, CSS, license and illustration notices, WebP header, SVG logo, original silent WebM and two caption tracks. It needs no network access. Public deployments show links to GitHub and the latest release. Opening the editor from disk hides these links.

## How the editor works

| File | Responsibility |
| --- | --- |
| `src/core.js` | Plain-text caption parsing, slide detection, time refinement, grouping and edits |
| `src/project.js` | Validation of saved projects and recording metadata |
| `src/detect.js` | Cropping, seeking in a second video element, sampling, cancellation and JPEG capture |
| `src/view.js` | Player controls, slide and caption tracking, search, languages and notes |
| `src/reader.js` | Standalone HTML handout, playback highlights and print styles |
| `src/markdown.js` | Plain-text Markdown and relative JPEG attachments in a UTF-8 ZIP |
| `src/app.js` | File selection, state transitions and export |

The scanner resizes the chosen area to 96 × 54. A sampled pixel counts as changed when at least one RGB channel moves by 48 or more. The threshold is the fraction of changed pixels relative to the current slide's first sample. A look-ahead skips some flashes and intermediate frames. Gradual edits below the threshold keep the latest frame. Similar slides revisited later can become separate pages.

For each candidate cut, the browser compares intermediate frames with the neighboring samples, narrowing the interval to at most 125 ms. This is a stopping criterion. Actual accuracy depends on the recording, transitions, decoding and sampling interval. A slide that never appears in the samples cannot be recovered automatically.

Slide start times and representative frame times are separate. Replacing a picture preserves the boundary. Inserting or merging a page recomputes caption ownership by start time. Notes move to the previous page on merge. A scan commits its results only after all captures succeed.

## Editable projects

The version 1 JSON document has `format: "SlideSnips"` and `version: 1`. Its `video` record contains a base filename, dimensions and duration in seconds. An empty filename denotes the bundled WebM. `pages` contains JPEG data URLs, start and frame times, notes and optional stars. `cues` contains start times (`t`), optional end times (`end`) in seconds and plain `text`. Older v1 files without `end` still load. The remaining fields store the caption filename, playback position and rate, sampling interval, change threshold and normalized crop rectangle.

When loading a project the editor validates the record, reconstructs allowed fields and decodes each JPEG before adopting it. It never opens a path from the JSON. A recording must match the resolution and duration within 250 ms. This is a compatibility check and does not establish identity. Undo history, search state, object URLs and source video bytes stay out of the project.

## Browser checks

The optional browser check needs Playwright Core and a locally installed desktop browser. It runs with network access disabled in the browser context and uses only the bundled sample.

```sh
npm install --no-save --package-lock=false playwright-core
node scripts/smoke.cjs
node scripts/project.cjs
node scripts/markdown.cjs
node scripts/captions.cjs
```

The default channel is `msedge` on Windows or `chrome` elsewhere. Override it with the `BROWSER_CHANNEL` environment variable. The check exercises imports, seeking, editing, invalid files, a real HTML download, filtered reading, print visibility and linking the original recording.

The second check saves a project through the UI, closes the original tab, edits without the source, relinks the recording and downloads a handout. It also covers filtered navigation, locating the current caption with a detached video, undo, malformed projects, saved playback speed, starred notes and the bundled demo. Pass a downloaded standalone HTML file as the argument to test a release build.

The Markdown check downloads full and filtered archives in both languages, exercises the empty-result state and checks menu placement down to 320 pixels. An optional output directory keeps the examples and screenshots. Caption grouping always uses the full timeline before filtering, so skipped slides keep their captions out of the selection.

For manual verification, open `index.html` from disk, search for **background** in English or **背景** in Chinese and click the matching caption. The third slide begins at 12 s and the line begins at 15 s. With the default settings, the original sample produces five slides and ten captions. Print preview should include all five slides even when the search box contains a query.

The caption check imports and saves SRT data offline, tests timing correction, cross-slide moves and cancellation, then reopens both current and older v1 records. Supply an optional output directory followed by the path to a downloaded HTML file to test the release build.
