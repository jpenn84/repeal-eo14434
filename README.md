# Repeal EO 14434

A lightweight Chrome extension (Manifest V3) that automatically replaces **"Super Intelligence"** and **"SI"** back with **"Artificial Intelligence"** and **"AI"** on `.gov` websites.

## Features

- **`.gov` TLD only:** Restricted via Chrome match patterns (`*://*.gov/*`) and a hostname check, so non-`.gov` sites (including `.gov.uk`, `.com`, etc.) are never touched.
- **Smart text substitution:**
  - Replaces `"Super Intelligence"` → `"Artificial Intelligence"` while preserving capitalization (`Title Case`, `UPPERCASE`, `lowercase`) and adjusting the preceding article (`"a Super Intelligence"` → `"an Artificial Intelligence"`).
  - Replaces standalone uppercase `"SI"` → `"AI"` (including `"SI's"`, `"SI-powered"`, `"SI system"`) while ignoring lowercase/mixed-case `"si"`/`"Si"` and avoiding common metric system references (e.g., `"SI units"`, `"International System of Units (SI)"`).
- **DOM-safe & SPA-ready:** Operates strictly on visible `Text` nodes and `document.title` (skipping `<script>`, `<style>`, `<code>`, `<pre>`, form inputs, and `contenteditable` fields) and watches dynamically loaded content via `MutationObserver`.
- **Instant toggle popup:** Click the extension icon to pause or re-enable substitutions on `.gov` pages without reloading, and see how many replacements were made on the current page.

## Installation (Unpacked Extension in Chrome)

1. Open Chrome and navigate to `chrome://extensions/`.
2. Enable **Developer mode** using the toggle in the top-right corner.
3. Click **Load unpacked**.
4. Select this project folder (`repeal-eo14434`).
5. Visit any `.gov` website — replacements take effect automatically.

## Running Tests

Requires Node.js 18+ (uses the built-in `node:test` runner, no external dependencies):

```bash
node --test tests/replacer.test.js
```

## Project Structure

- `manifest.json` — Chrome Manifest V3 configuration scoped to `*://*.gov/*`.
- `replacer.js` — Pure text substitution engine and `.gov` hostname check.
- `content.js` — Content script that walks text nodes, updates `document.title`, observes DOM updates, and supports live toggling.
- `popup.html`, `popup.css`, `popup.js` — Toolbar popup for toggling the extension and viewing replacement counts.
- `icons/` — Extension icons (`16x16`, `48x48`, `128x128`).
- `tests/replacer.test.js` — Unit tests for substitution rules and edge cases.
