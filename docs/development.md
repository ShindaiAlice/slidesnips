# Working on SlideSnips

Edit `src/` and keep the generated `index.html` in sync so a visitor can download one file from GitHub. Use Node.js 20 or newer at the repository root.

```sh
node build.js
node --test
```

The build inlines the scripts, CSS, MIT license, original silent WebM and two caption tracks. It needs no network access.

## How the editor works

| File | Responsibility |
| --- | --- |
| `src/core.js` | Plain-text caption parsing, slide detection, time refinement, grouping and edits |
| `src/detect.js` | Cropping, seeking in a second video element, sampling, cancellation and JPEG capture |
| `src/view.js` | Player controls, results, language selection and notes |
| `src/reader.js` | Standalone HTML handout and print styles |
| `src/app.js` | File selection, state transitions and export |

The scanner resizes the chosen area to 96 × 54. A sampled pixel counts as changed when at least one RGB channel moves by 48 or more. The threshold is the fraction of changed pixels relative to the current slide's first sample. A look-ahead skips some flashes and intermediate frames. Gradual edits below the threshold keep the latest frame. Similar slides revisited later can become separate pages.

For each candidate cut, the browser compares intermediate frames with the neighboring samples, narrowing the interval to at most 125 ms. This is a stopping criterion. Actual accuracy depends on the recording, transitions, decoding and sampling interval. A slide that never appears in the samples cannot be recovered automatically.

Slide start times and representative frame times are separate. Replacing a picture preserves the boundary. Inserting or merging a page recomputes caption ownership by start time. Notes move to the previous page on merge. A scan commits its results only after all captures succeed.

## Browser check

The optional browser check needs Playwright Core and a locally installed desktop browser. It runs with network access disabled in the browser context and uses only the bundled sample.

```sh
npm install --no-save --package-lock=false playwright-core
node scripts/smoke.cjs
```

The default channel is `msedge` on Windows or `chrome` elsewhere. Override it with the `BROWSER_CHANNEL` environment variable. The check exercises imports, seeking, editing, invalid files, a real HTML download, filtered reading, print visibility and linking the original recording.

For manual verification, open `index.html` from disk, search for **background** in English or **背景** in Chinese and click the matching caption. The third slide begins at 12 s and the line begins at 15 s. With the default settings, the original sample produces five slides and ten captions. Print preview should include all five slides even when the search box contains a query.
