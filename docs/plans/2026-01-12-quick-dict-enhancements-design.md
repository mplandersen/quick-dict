# Quick Dict Enhancements Design

**Date:** 2026-01-12
**Status:** Approved

## Overview

Enhance Quick Dict Chrome extension with automatic single-word definition lookup and four typography themes. Users can test three different popup approaches via separate git branches.

## Goals

1. Automatically show definitions when users select exactly one word (no multi-word phrases)
2. Provide four distinct typography themes users can toggle in settings
3. Improve visual design to avoid "AI slop" aesthetic - use terminal/Anthropic/Wikipedia-inspired fonts
4. Create three separate branches for different popup approaches to test UX

## Branch Strategy

Three feature branches for isolated testing via `git checkout`:

- **feature/floating-tooltip** - Tooltip appears next to selected word on page
- **feature/auto-popup** - Browser action popup automatically opens on selection
- **feature/inline-expansion** - Definition expands inline within page content

Each branch shares the same typography system foundation.

## Typography System (All Branches)

### Theme Definitions

**1. Monospace Theme**
- Font: `'JetBrains Mono', 'Fira Code', 'SF Mono', Consolas, monospace`
- Size: 14px, line-height: 1.5, letter-spacing: 0.02em
- Aesthetic: Clean technical terminal feel

**2. Anthropic Theme**
- Headers: `'Tiempos Text', Georgia, serif`
- Body: `'GT America', -apple-system, BlinkMacSystemFont, sans-serif`
- Size: 16px, line-height: 1.6
- Aesthetic: Sophisticated editorial mix

**3. Wikipedia Classic Theme**
- Font: `Georgia, 'Times New Roman', serif`
- Size: 16px, line-height: 1.65
- Aesthetic: Scholarly traditional

**4. Modern Sans Theme**
- Font: `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`
- Size: 15px, line-height: 1.55
- Aesthetic: Clean minimal

### Implementation

**CSS Custom Properties:**
Define theme variables in stylesheet:
```css
.theme-monospace {
  --font-primary: 'JetBrains Mono', monospace;
  --font-size-base: 14px;
  --line-height: 1.5;
  --letter-spacing: 0.02em;
}
/* ... other themes */
```

**Settings Storage:**
- Add `typographyTheme` key to `chrome.storage.sync`
- Default: `"monospace"`
- Options: `"monospace"`, `"anthropic"`, `"wikipedia"`, `"sans"`

**Settings UI (options.html):**
Add dropdown to existing API key configuration page:
```html
<label for="typographyTheme">Typography Style:</label>
<select id="typographyTheme">
  <option value="monospace">Terminal/Monospace</option>
  <option value="anthropic">Anthropic Style</option>
  <option value="wikipedia">Wikipedia Classic</option>
  <option value="sans">Modern Sans-Serif</option>
</select>
```

**Theme Application:**
Each popup implementation reads stored theme on load and applies corresponding CSS class to root element.

## Single-Word Detection

**Regex:** `/^\s*\w+\s*$/`
- Allows surrounding whitespace
- Exactly one word (Unicode word characters)
- Handles international text

**Behavior:**
- Only trigger automatic popup for single words
- Multi-word selections are ignored (no action)
- Empty selections ignored

## Branch 1: Floating Tooltip

### Architecture

**Content Script (script.js):**
1. Listen for `mouseup` events
2. Validate selection is single word
3. Get selection coordinates via `Range.getBoundingClientRect()`
4. Send message to background script requesting definition
5. Receive definition response
6. Inject tooltip DOM element positioned near selection
7. Add click-outside and ESC key listeners for dismissal

**Tooltip Styling:**
- Position: Absolute, positioned 10px below selection
- Smart positioning: Flip above if near viewport bottom
- Width: Max 360px
- Shadow: `box-shadow: 0 4px 12px rgba(0,0,0,0.15)`
- Z-index: 999999 (appear over page content)
- Close button (×) in top-right corner
- Applies selected typography theme

**Definition Fetching:**
- Background script handles Wordnik API call (existing logic)
- Returns definition array via message response
- Content script populates tooltip HTML

**Cleanup:**
- Remove tooltip on click outside
- Remove on ESC key press
- Remove on new word selection

## Branch 2: Auto-Popup

### Architecture

**Content Script (script.js):**
1. Listen for `mouseup` events
2. Validate selection is single word
3. Send message to background script with word

**Background Script (background.js):**
1. Store word in `window.word` (existing behavior)
2. Trigger popup open (browser action)

**Important Limitation:**
Chrome restricts programmatic popup opening without user gesture.

**Fallback Approach:**
- Show badge on extension icon (number or "!")
- User clicks icon to open popup (one extra click)
- Popup reads word from background page and displays definition

**Popup (pop.html/pop.js):**
- Existing logic unchanged
- Read word from background page
- Fetch from Wordnik API
- Apply selected typography theme from storage
- Auto-closes on click outside (default browser behavior)

## Branch 3: Inline Expansion

### Architecture

**Content Script (script.js):**
1. Listen for `mouseup` events
2. Validate selection is single word
3. Wrap selected word in `<span class="quickdict-highlighted">`
4. Apply highlight styling (subtle underline or background)
5. Send message to background script requesting definition
6. Insert definition container after word's parent element

**Definition Container:**
- Part of document flow (pushes content down, not floating)
- Slide-down animation: `transition: max-height 0.3s ease`
- Width matches containing element (responsive)
- Close button to collapse and remove highlight
- Applies selected typography theme

**Styling:**
- Highlighted word: Subtle underline or light background
- Container: Card-style with padding and border
- Respects page layout

**State Management:**
- Only one word highlighted at a time
- Selecting new word removes previous highlight and definition
- Dismissible via close button, clicking elsewhere, or ESC key

**Edge Cases:**
- Handle selections in `<input>`, `<textarea>`, contenteditable
- Skip or handle gracefully

## Error Handling (All Branches)

**API Failures:**
- Display friendly error in selected typography theme
- Suggest checking API key and internet connection

**Missing API Key:**
- Clear message directing to settings page
- Link to options page

**Network Errors:**
- Suggest retry
- Show error in consistent styling

**No Definition Found:**
- Clear message: "No definition found for this word"
- Maintain visual consistency

## Testing Strategy

1. Load base implementation with typography system
2. Create three feature branches
3. Implement each popup approach independently
4. Test each branch by checking out and reloading extension
5. Test all four typography themes within each branch
6. Evaluate UX of each approach
7. Choose winning approach or iterate

## Future Considerations

- Manifest V3 migration (current uses V2)
- Additional dictionary sources beyond Wordnik
- Pronunciation audio
- Example sentences
- Word history/favorites

## Success Criteria

- Single-word selections trigger automatic lookup
- Multi-word selections are ignored
- All four typography themes render correctly and distinctly
- Clean, professional visual design
- All three popup approaches functional and testable
- No regressions to existing functionality
