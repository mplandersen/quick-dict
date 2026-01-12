# Wordnik API Integration Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Complete the Quick Dict Chrome extension by integrating Wordnik API to fetch and display word definitions when users select text and click the extension icon.

**Architecture:** Keep the existing three-component architecture (content script → background script → popup). The popup will fetch definitions from Wordnik API when opened, using the word stored in the background page. API key will be configured via Chrome extension options page and stored in chrome.storage.sync.

**Tech Stack:** Chrome Extension Manifest V2, Wordnik API v4, vanilla JavaScript

---

## Task 1: Create API Key Configuration

**Files:**
- Create: `options.html`
- Create: `options.js`
- Modify: `manifest.json:20`

**Step 1: Create options page HTML**

Create `options.html`:

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Quick Dict Options</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            padding: 20px;
            max-width: 500px;
        }
        .form-group {
            margin-bottom: 15px;
        }
        label {
            display: block;
            margin-bottom: 5px;
            font-weight: bold;
        }
        input[type="text"] {
            width: 100%;
            padding: 8px;
            border: 1px solid #ccc;
            border-radius: 4px;
            box-sizing: border-box;
        }
        button {
            background-color: #4CAF50;
            color: white;
            padding: 10px 20px;
            border: none;
            border-radius: 4px;
            cursor: pointer;
        }
        button:hover {
            background-color: #45a049;
        }
        .status {
            margin-top: 10px;
            padding: 10px;
            border-radius: 4px;
            display: none;
        }
        .status.success {
            background-color: #d4edda;
            color: #155724;
        }
        .info {
            background-color: #e7f3fe;
            padding: 10px;
            border-left: 4px solid #2196F3;
            margin-bottom: 20px;
        }
        .info a {
            color: #2196F3;
        }
    </style>
</head>
<body>
    <h1>Quick Dict Options</h1>

    <div class="info">
        <p><strong>Need an API key?</strong></p>
        <p>Sign up for a free Wordnik API key at: <a href="https://developer.wordnik.com" target="_blank">developer.wordnik.com</a></p>
    </div>

    <div class="form-group">
        <label for="apiKey">Wordnik API Key:</label>
        <input type="text" id="apiKey" placeholder="Enter your Wordnik API key">
    </div>

    <button id="saveButton">Save</button>

    <div id="status" class="status"></div>

    <script src="options.js"></script>
</body>
</html>
```

**Step 2: Create options page JavaScript**

Create `options.js`:

```javascript
// Load saved API key when page opens
document.addEventListener('DOMContentLoaded', function() {
    chrome.storage.sync.get(['wordnikApiKey'], function(result) {
        if (result.wordnikApiKey) {
            document.getElementById('apiKey').value = result.wordnikApiKey;
        }
    });
});

// Save API key when button clicked
document.getElementById('saveButton').addEventListener('click', function() {
    const apiKey = document.getElementById('apiKey').value.trim();

    if (!apiKey) {
        showStatus('Please enter an API key', false);
        return;
    }

    chrome.storage.sync.set({ wordnikApiKey: apiKey }, function() {
        showStatus('API key saved successfully!', true);
    });
});

function showStatus(message, isSuccess) {
    const statusDiv = document.getElementById('status');
    statusDiv.textContent = message;
    statusDiv.className = 'status ' + (isSuccess ? 'success' : 'error');
    statusDiv.style.display = 'block';

    setTimeout(function() {
        statusDiv.style.display = 'none';
    }, 3000);
}
```

**Step 3: Add options page to manifest**

In `manifest.json`, add after line 19 (after browser_action):

```json
    },
    "options_page": "options.html",
    "permissions": [
        "storage"
    ]
```

**Step 4: Test options page**

Manual test steps:
1. Reload extension at `chrome://extensions/`
2. Click "Details" on Quick Dict extension
3. Click "Extension options"
4. Verify options page opens with API key input field
5. Enter test value "test123" and click Save
6. Verify "API key saved successfully!" message appears
7. Refresh the options page
8. Verify "test123" is still in the input field

**Step 5: Commit**

```bash
git add options.html options.js manifest.json
git commit -m "feat: add API key configuration page"
```

---

## Task 2: Update Popup UI for Definitions

**Files:**
- Modify: `pop.html:1-11`

**Step 1: Replace popup HTML with definition display**

Replace entire content of `pop.html`:

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Quick Dict</title>
    <style>
        body {
            width: 400px;
            min-height: 200px;
            font-family: Arial, sans-serif;
            padding: 15px;
            margin: 0;
        }
        h2 {
            margin-top: 0;
            color: #333;
            border-bottom: 2px solid #4CAF50;
            padding-bottom: 10px;
        }
        .word {
            font-size: 24px;
            font-weight: bold;
            color: #4CAF50;
        }
        .loading {
            text-align: center;
            padding: 20px;
            color: #666;
        }
        .error {
            background-color: #ffebee;
            color: #c62828;
            padding: 10px;
            border-radius: 4px;
            margin: 10px 0;
        }
        .no-word {
            color: #666;
            font-style: italic;
        }
        .definition {
            margin: 15px 0;
            padding: 10px;
            background-color: #f5f5f5;
            border-radius: 4px;
        }
        .part-of-speech {
            font-style: italic;
            color: #666;
            font-size: 14px;
            margin-bottom: 5px;
        }
        .definition-text {
            line-height: 1.6;
        }
        .configure-link {
            display: block;
            text-align: center;
            margin-top: 10px;
            color: #2196F3;
            text-decoration: none;
        }
        .configure-link:hover {
            text-decoration: underline;
        }
    </style>
</head>
<body>
    <div id="content">
        <div class="loading">Loading...</div>
    </div>
    <script src="pop.js"></script>
</body>
</html>
```

**Step 2: Test popup UI structure**

Manual test steps:
1. Reload extension
2. Select any word on a webpage
3. Click extension icon
4. Verify popup opens showing "Loading..."
5. Verify popup is 400px wide with proper styling

**Step 3: Commit**

```bash
git add pop.html
git commit -m "feat: update popup UI for definition display"
```

---

## Task 3: Implement Wordnik API Integration

**Files:**
- Modify: `pop.js:1-9`
- Modify: `manifest.json:21-23`

**Step 1: Add HTTPS permission to manifest**

In `manifest.json`, update the permissions array to include Wordnik API:

```json
    "permissions": [
        "storage",
        "https://api.wordnik.com/*"
    ]
```

**Step 2: Replace pop.js with API integration**

Replace entire content of `pop.js`:

```javascript
// Main entry point
document.addEventListener('DOMContentLoaded', function() {
    initializePopup();
});

async function initializePopup() {
    const contentDiv = document.getElementById('content');

    // Get the selected word from background page
    const bgPage = chrome.extension.getBackgroundPage();
    const word = bgPage.word;

    // Check if there's a word selected
    if (!word || word.trim() === '') {
        contentDiv.innerHTML = '<p class="no-word">No word selected. Select a word on any webpage and click the extension icon.</p>';
        return;
    }

    // Get API key from storage
    chrome.storage.sync.get(['wordnikApiKey'], async function(result) {
        const apiKey = result.wordnikApiKey;

        if (!apiKey) {
            contentDiv.innerHTML = `
                <div class="error">
                    <p>API key not configured.</p>
                    <p>Please set up your Wordnik API key in the extension options.</p>
                </div>
                <a href="#" class="configure-link" id="optionsLink">Configure API Key</a>
            `;
            document.getElementById('optionsLink').addEventListener('click', function(e) {
                e.preventDefault();
                chrome.runtime.openOptionsPage();
            });
            return;
        }

        // Fetch and display definition
        await fetchAndDisplayDefinition(word, apiKey, contentDiv);
    });
}

async function fetchAndDisplayDefinition(word, apiKey, contentDiv) {
    try {
        // Show loading state with word
        contentDiv.innerHTML = `
            <h2><span class="word">${escapeHtml(word)}</span></h2>
            <div class="loading">Fetching definition...</div>
        `;

        // Fetch definitions from Wordnik API
        const url = `https://api.wordnik.com/v4/word.json/${encodeURIComponent(word)}/definitions?limit=5&includeRelated=false&useCanonical=true&includeTags=false&api_key=${apiKey}`;

        const response = await fetch(url);

        if (!response.ok) {
            if (response.status === 404) {
                contentDiv.innerHTML = `
                    <h2><span class="word">${escapeHtml(word)}</span></h2>
                    <div class="error">No definition found for this word.</div>
                `;
                return;
            }
            throw new Error(`API request failed: ${response.status}`);
        }

        const definitions = await response.json();

        if (!definitions || definitions.length === 0) {
            contentDiv.innerHTML = `
                <h2><span class="word">${escapeHtml(word)}</span></h2>
                <div class="error">No definition found for this word.</div>
            `;
            return;
        }

        // Display definitions
        displayDefinitions(word, definitions, contentDiv);

    } catch (error) {
        console.error('Error fetching definition:', error);
        contentDiv.innerHTML = `
            <h2><span class="word">${escapeHtml(word)}</span></h2>
            <div class="error">
                <p>Error fetching definition: ${escapeHtml(error.message)}</p>
                <p>Please check your API key and internet connection.</p>
            </div>
            <a href="#" class="configure-link" id="optionsLink">Configure API Key</a>
        `;
        document.getElementById('optionsLink').addEventListener('click', function(e) {
            e.preventDefault();
            chrome.runtime.openOptionsPage();
        });
    }
}

function displayDefinitions(word, definitions, contentDiv) {
    let html = `<h2><span class="word">${escapeHtml(word)}</span></h2>`;

    definitions.forEach(function(def) {
        html += '<div class="definition">';

        if (def.partOfSpeech) {
            html += `<div class="part-of-speech">${escapeHtml(def.partOfSpeech)}</div>`;
        }

        html += `<div class="definition-text">${escapeHtml(def.text)}</div>`;
        html += '</div>';
    });

    contentDiv.innerHTML = html;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
```

**Step 3: Test API integration without API key**

Manual test steps:
1. Reload extension
2. Select word "hello" on any webpage
3. Click extension icon
4. Verify error message: "API key not configured"
5. Click "Configure API Key" link
6. Verify options page opens

**Step 4: Test API integration with invalid API key**

Manual test steps:
1. In options page, enter "invalid-key-123"
2. Click Save
3. Select word "test" on webpage
4. Click extension icon
5. Verify error message about API request failure

**Step 5: Commit**

```bash
git add pop.js manifest.json
git commit -m "feat: implement Wordnik API integration in popup"
```

---

## Task 4: End-to-End Testing with Real API Key

**Files:**
- None (manual testing only)

**Step 1: Obtain Wordnik API key**

Manual steps:
1. Go to https://developer.wordnik.com
2. Sign up for free account
3. Navigate to API key section
4. Copy the API key

**Step 2: Configure extension with real API key**

Manual steps:
1. Open extension options page
2. Paste real Wordnik API key
3. Click Save
4. Verify success message

**Step 3: Test with single word**

Manual test steps:
1. Select word "serendipity" on any webpage
2. Click extension icon
3. Expected results:
   - Popup shows "serendipity" as heading
   - Shows part of speech (noun)
   - Shows definition text
   - No error messages

**Step 4: Test with multi-word selection**

Manual test steps:
1. Select phrase "hello world" on webpage
2. Click extension icon
3. Expected results:
   - Popup attempts to fetch definition for "hello world"
   - Either shows definition or "No definition found" (both acceptable)

**Step 5: Test with no selection**

Manual test steps:
1. Click anywhere on webpage without selecting text
2. Click extension icon
3. Expected result:
   - Shows "No word selected" message with instruction

**Step 6: Test error handling**

Manual test steps:
1. Disconnect internet
2. Select word "test"
3. Click extension icon
4. Expected result:
   - Shows error message about network/API failure
   - Shows link to configure API key

**Step 7: Document testing results**

Create a simple test log noting which scenarios passed/failed.

---

## Task 5: Final Cleanup and Documentation

**Files:**
- Modify: `CLAUDE.md`
- Create: `README.md`

**Step 1: Update CLAUDE.md with current state**

In `CLAUDE.md`, replace the "## Development Notes" section with:

```markdown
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

### Architecture
- **Content Script (script.js)**: Captures text selections on all web pages
- **Background Script (background.js)**: Stores selected text for popup access
- **Popup (pop.html + pop.js)**: Fetches and displays definitions from Wordnik API
- **Options (options.html + options.js)**: Manages API key configuration

### Known Limitations
- Uses Manifest V2 (deprecated; Chrome will eventually require V3)
- Displays up to 5 definitions per word
- Requires internet connection for API calls
```

**Step 2: Create user-facing README**

Create `README.md`:

```markdown
# Quick Dict - Word Definition Chrome Extension

A simple Chrome extension that provides quick word definition lookups using the Wordnik API.

## Features

- Select any word on any webpage
- Click the extension icon to see definitions
- Clean, readable definition display
- Free to use with Wordnik API key

## Installation

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" (toggle in top right)
4. Click "Load unpacked"
5. Select the extension directory

## Setup

1. Get a free API key from [Wordnik Developer Portal](https://developer.wordnik.com)
2. Click the Quick Dict extension icon in Chrome
3. Click "Extension options" or right-click the icon and select "Options"
4. Enter your API key and click Save

## Usage

1. Select any word on a webpage
2. Click the Quick Dict extension icon
3. View definitions in the popup window

## API Key

This extension requires a free Wordnik API key. Sign up at https://developer.wordnik.com

## License

MIT
```

**Step 3: Commit documentation**

```bash
git add CLAUDE.md README.md
git commit -m "docs: update documentation for completed Wordnik integration"
```

---

## Completion Checklist

- [ ] API key configuration page works
- [ ] Popup displays definitions from Wordnik API
- [ ] Error handling for missing API key
- [ ] Error handling for API failures
- [ ] Error handling for no word selected
- [ ] Manual testing completed with real API key
- [ ] Documentation updated

## Future Enhancements (Out of Scope)

The following are NOT part of this plan but could be future improvements:
- Migrate to Manifest V3
- Add pronunciation audio
- Add example sentences
- Add synonyms/antonyms
- Offline caching of looked-up words
- Dark mode UI
