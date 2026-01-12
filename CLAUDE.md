# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Chrome extension called "Quick Dict" that provides word definition lookup functionality. It uses Manifest V2 and captures text selections across all web pages.

## Architecture

The extension follows a standard Chrome extension architecture with three main components:

### Content Script (script.js)
- Injected into all web pages via `manifest.json` content_scripts
- Listens for `mouseup` events to capture text selections
- Sends selected text to the background script via `chrome.runtime.sendMessage()`

### Background Script (background.js)
- Persistent background page that runs independently
- Receives messages from content scripts via `chrome.runtime.onMessage`
- Stores the selected word in `window.word` for access by the popup

### Browser Action Popup (pop.html + pop.js)
- Activated when the user clicks the extension icon
- `pop.js` retrieves the stored word from the background page using `chrome.extension.getBackgroundPage()`
- Fetches word definitions from Wordnik API and displays them in the popup
- Handles error states (no word selected, missing API key, API failures)

### Options Page (options.html + options.js)
- Manages API key configuration
- Stores API key in `chrome.storage.sync` for cross-device synchronization
- Accessible via extension options or right-click context menu

## Development Notes

### Loading the Extension
1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" in the top right
3. Click "Load unpacked" and select this directory
4. The extension will be loaded with the Mana Drop logo as its icon

### Initial Setup
1. Click "Details" on the Quick Dict extension
2. Click "Extension options"
3. Get a free API key from https://developer.wordnik.com
4. Enter the API key and click Save

### Using the Extension
1. Select any word on any webpage
2. Click the Quick Dict extension icon
3. View the definition in the popup

### Testing Changes
After modifying files:
1. Return to `chrome://extensions/`
2. Click the reload icon on the Quick Dict extension card
3. Reload any web pages where you want to test content script changes

### Known Limitations
- Uses Manifest V2 (deprecated; Chrome will eventually require V3)
- Displays up to 5 definitions per word
- Requires internet connection for API calls
