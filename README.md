# Readwell

A browser extension that reflows any web page for dyslexic and ADHD readers, with read-aloud.

Live demo: https://aditya2375.github.io/readwell/

## What it does

Open any article, press `Alt` + `R`, and the page is rebuilt as a reader:

- **Dyslexia mode** - Atkinson Hyperlegible, wider letter and word spacing, 1.85 line height, left aligned text with no justification, and a line length that stays near 62 characters on any screen.
- **Focus mode** - paragraphs are split into chunks of about two sentences, and everything except the paragraph you are reading fades back. The focus follows your scroll.
- **Read aloud** - the browser's speech engine reads sentence by sentence and highlights the sentence it is on. Rate is adjustable, pause and resume keep their place.

Both modes combine, and text size, spacing, line width and theme (paper, night, high contrast) are adjustable from the reader or from the toolbar popup.

## Install

1. Download the zip: https://github.com/Aditya2375/readwell/archive/refs/heads/main.zip and unzip it.
2. Open `chrome://extensions`, turn on Developer mode, click **Load unpacked** and pick the unzipped folder.
3. Open an article and press `Alt` + `R`.

Works in Chrome and Edge 116+.

## How it works

`src/engine.js` does the work and is shared by the extension and the demo page.

1. **Extract.** The document is cloned, and navigation, headers, footers, sidebars, forms and anything marked `aria-hidden` are removed. Every container is then scored by the amount of paragraph text it holds minus the share of that text inside links. The best scoring container is the article.
2. **Reflow.** Blocks are emitted in reading order and rendered inside a shadow root, so page CSS cannot reach the reader and the reader cannot leak into the page. Each sentence is wrapped in a `span`, which is what makes highlighting and chunking possible.
3. **Focus.** On scroll, the paragraph crossing the reading line gets a class and the rest of the article drops to 28% opacity. The scroll handler is throttled with `requestAnimationFrame`.
4. **Speak.** `SpeechSynthesis` speaks one utterance per sentence, and the `onend` handler queues the next one, so pause, resume and the highlight stay in step.

## Files

```
manifest.json          extension manifest (MV3)
src/engine.js          extraction, reflow, focus, speech
src/content.js         mounts the reader, keyboard shortcut, storage
src/popup.html/.js/.css  toolbar popup
fonts/                 Atkinson Hyperlegible (SIL Open Font License)
docs/                  the demo site served by GitHub Pages
```

`docs/engine.js` is a copy of `src/engine.js` so the demo page can load the same code.

## What it stores

Mode, text size, spacing, theme and the sites you asked it to open on, in `chrome.storage.sync`. There is no server and no network request after install.

## Limits

It cannot reflow text drawn inside a canvas, or an article that is only rendered after a paywall script runs. Sites that put the article inside a cross-origin iframe are out of reach too, because the script only runs in the top frame.

## License

MIT. Copyright (c) 2026 Aditya Kulkarni.

The bundled font is Atkinson Hyperlegible by the Braille Institute of America, licensed under the SIL Open Font License 1.1 (`fonts/OFL.txt`).
