// Main entry point
document.addEventListener('DOMContentLoaded', function() {
    initializePopup();
});

function initializePopup() {
    const contentDiv = document.getElementById('content');

    // Get the selected word from background page
    const bgPage = chrome.extension.getBackgroundPage();

    // Verify background page is available
    if (!bgPage || !bgPage.word || bgPage.word.trim() === '') {
        contentDiv.innerHTML = '<p class="no-word">No word selected. Select a word on any webpage and click the extension icon.</p>';
        return;
    }

    const word = bgPage.word;

    // Get API key from storage
    chrome.storage.sync.get(['wordnikApiKey'], function(result) {
        if (chrome.runtime.lastError) {
            contentDiv.innerHTML = '<div class="error">Error accessing storage. Please try again.</div>';
            return;
        }

        const apiKey = result.wordnikApiKey;

        if (!apiKey) {
            contentDiv.innerHTML = `
                <div class="error">
                    <p>API key not configured.</p>
                    <p>Please set up your Wordnik API key in the extension options.</p>
                </div>
                <a href="#" class="configure-link" id="optionsLink">Configure API Key</a>
            `;
            setupOptionsLink();
            return;
        }

        // Fetch and display definition
        fetchAndDisplayDefinition(word, apiKey, contentDiv);
    });
}

async function fetchAndDisplayDefinition(word, apiKey, contentDiv) {
    try {
        // Show loading state with word
        contentDiv.innerHTML = `
            <h2><span class="word">${escapeHtml(word)}</span></h2>
            <div class="loading">Fetching definition...</div>
        `;

        // Fetch definitions from Wordnik API (use lowercase for better API results)
        const lookupWord = word.toLowerCase();
        const url = `https://api.wordnik.com/v4/word.json/${encodeURIComponent(lookupWord)}/definitions?limit=5&includeRelated=false&useCanonical=true&includeTags=false&api_key=${apiKey}`;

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

        const rawDefinitions = await response.json();

        // Filter out definitions that don't have a text property
        const definitions = rawDefinitions.filter(function(def) {
            return def.text && def.text.trim() !== '';
        });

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
        setupOptionsLink();
    }
}

function setupOptionsLink() {
    const optionsLink = document.getElementById('optionsLink');
    if (optionsLink) {
        optionsLink.addEventListener('click', function(e) {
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
