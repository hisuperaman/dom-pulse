# DOM Pulse

A lightweight Chrome extension that watches a page for DOM changes and **instantly clicks every element matching your filter**.

It's event-driven (a `MutationObserver`), not a timer. Matching buttons are clicked the moment they appear or change, in the same tick.

## Install locally

1. Download this repo (`git clone` or **Code → Download ZIP**, then unzip it).
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode** (top-right).
4. Click **Load unpacked** and pick the `dom-pulse` folder (the one with `manifest.json`).
5. Pin **DOM Pulse** from the puzzle-piece menu so it shows in the toolbar.

After you change the code, click the ↻ reload icon on the extension card, then refresh the target page.

## Usage

1. Open the page you want to automate and click the DOM Pulse icon.
2. Click **+ Add rule for this site**. The URL is filled in for you.
3. Fill in the rule:

| Field | Meaning |
|---|---|
| **Page URL** | Pages the rule runs on. `*` is a wildcard, e.g. `https://site.com/tasks/*`. Leave it empty for all pages. |
| **CSS selector** | The elements to click, e.g. `button.worker-primary-button`. |
| **Text contains** | Optional. Only click elements whose text includes this (case-insensitive), e.g. `Accept Post`. |
| **Cooldown ms** | The shortest wait before the *same* element can be clicked again. New elements are always clicked immediately. |

Changes save automatically and apply right away. You don't need to reload the page.

The toolbar badge shows how many clicks were made in the current tab. Use the switch in the header to turn everything off.

### Example

For this button:

```html
<button class="worker-primary-button min-h-[36px] py-1 px-3 text-xs">…Accept Post</button>
```

use selector `button.worker-primary-button` and text `Accept Post`.

## Notes

- Disabled buttons (`disabled` or `aria-disabled="true"`) are skipped. They're clicked as soon as they become enabled.
- Only the top-level page is watched, not iframes.
