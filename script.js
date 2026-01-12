console.log("Quick Dict content script loaded");

window.addEventListener('mouseup', handleSelection);

function handleSelection() {
    const selectedText = window.getSelection().toString();

    // Check if selection is exactly one word
    if (!selectedText || !isSingleWord(selectedText)) {
        return;
    }

    const word = selectedText.trim();
    console.log('Single word selected:', word);

    // Send word to background script
    chrome.runtime.sendMessage({
        action: 'wordSelected',
        word: word
    });

    // Get selection position for tooltip placement
    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();

        // Request definition and show tooltip
        requestDefinition(word, rect);
    }
}

function isSingleWord(text) {
    // Trim whitespace and check if it's a single word
    const trimmed = text.trim();
    // Match Unicode word characters only, no spaces or punctuation
    return /^\w+$/.test(trimmed);
}

function requestDefinition(word, rect) {
    // Get typography theme from storage
    chrome.storage.sync.get(['typographyTheme', 'wordnikApiKey'], function(result) {
        const theme = result.typographyTheme || 'monospace';
        const apiKey = result.wordnikApiKey;

        if (!apiKey) {
            showTooltip(word, null, rect, theme, 'API key not configured');
            return;
        }

        // Show loading tooltip
        showTooltip(word, null, rect, theme, null);

        // Fetch definition
        fetchDefinition(word, apiKey, rect, theme);
    });
}

function fetchDefinition(word, apiKey, rect, theme) {
    const lookupWord = word.toLowerCase();
    const url = `https://api.wordnik.com/v4/word.json/${encodeURIComponent(lookupWord)}/definitions?limit=5&includeRelated=false&useCanonical=true&includeTags=false&api_key=${apiKey}`;

    fetch(url)
        .then(response => {
            if (!response.ok) {
                throw new Error('Definition not found');
            }
            return response.json();
        })
        .then(rawDefinitions => {
            const definitions = rawDefinitions.filter(def => def.text && def.text.trim() !== '');

            if (definitions.length === 0) {
                showTooltip(word, null, rect, theme, 'No definition found');
                return;
            }

            showTooltip(word, definitions, rect, theme, null);
        })
        .catch(error => {
            console.error('Error fetching definition:', error);
            showTooltip(word, null, rect, theme, 'Error fetching definition');
        });
}

function showTooltip(word, definitions, rect, theme, errorMessage) {
    // Remove existing tooltip if present
    removeTooltip();

    // Create tooltip element
    const tooltip = document.createElement('div');
    tooltip.id = 'quickdict-tooltip';
    tooltip.className = `quickdict-tooltip theme-${theme}`;

    // Position tooltip
    positionTooltip(tooltip, rect);

    // Build tooltip content
    if (errorMessage) {
        tooltip.innerHTML = `
            <div class="quickdict-header">
                <span class="quickdict-word">${escapeHtml(word)}</span>
                <button class="quickdict-close">×</button>
            </div>
            <div class="quickdict-error">${escapeHtml(errorMessage)}</div>
        `;
    } else if (!definitions) {
        tooltip.innerHTML = `
            <div class="quickdict-header">
                <span class="quickdict-word">${escapeHtml(word)}</span>
                <button class="quickdict-close">×</button>
            </div>
            <div class="quickdict-loading">Loading...</div>
        `;
    } else {
        let defsHtml = '';
        definitions.forEach(def => {
            defsHtml += '<div class="quickdict-definition">';
            if (def.partOfSpeech) {
                defsHtml += `<div class="quickdict-pos">${escapeHtml(def.partOfSpeech)}</div>`;
            }
            defsHtml += `<div class="quickdict-text">${escapeHtml(def.text)}</div>`;
            defsHtml += '</div>';
        });

        tooltip.innerHTML = `
            <div class="quickdict-header">
                <span class="quickdict-word">${escapeHtml(word)}</span>
                <button class="quickdict-close">×</button>
            </div>
            <div class="quickdict-definitions">
                ${defsHtml}
            </div>
        `;
    }

    // Inject tooltip styles
    injectTooltipStyles();

    // Append to body
    document.body.appendChild(tooltip);

    // Add event listeners
    tooltip.querySelector('.quickdict-close').addEventListener('click', removeTooltip);
    document.addEventListener('click', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
}

function positionTooltip(tooltip, rect) {
    const scrollX = window.scrollX || window.pageXOffset;
    const scrollY = window.scrollY || window.pageYOffset;

    // Calculate position below selection
    let top = rect.bottom + scrollY + 10;
    let left = rect.left + scrollX;

    // Check if tooltip would go off bottom of viewport
    const tooltipHeight = 300; // estimated max height
    const viewportHeight = window.innerHeight;

    if (rect.bottom + tooltipHeight > viewportHeight) {
        // Position above selection instead
        top = rect.top + scrollY - tooltipHeight - 10;
    }

    tooltip.style.position = 'absolute';
    tooltip.style.top = `${top}px`;
    tooltip.style.left = `${left}px`;
    tooltip.style.zIndex = '999999';
}

function removeTooltip() {
    const existing = document.getElementById('quickdict-tooltip');
    if (existing) {
        existing.remove();
    }
    document.removeEventListener('click', handleClickOutside);
    document.removeEventListener('keydown', handleEscape);
}

function handleClickOutside(event) {
    const tooltip = document.getElementById('quickdict-tooltip');
    if (tooltip && !tooltip.contains(event.target)) {
        removeTooltip();
    }
}

function handleEscape(event) {
    if (event.key === 'Escape') {
        removeTooltip();
    }
}

function injectTooltipStyles() {
    // Check if styles already injected
    if (document.getElementById('quickdict-styles')) {
        return;
    }

    const style = document.createElement('style');
    style.id = 'quickdict-styles';
    style.textContent = `
        .quickdict-tooltip {
            position: absolute;
            max-width: 360px;
            background: white;
            border: 1px solid #ddd;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            padding: 0;
            font-family: var(--font-secondary);
            font-size: var(--font-size-base);
            line-height: var(--line-height);
            letter-spacing: var(--letter-spacing);
        }

        .quickdict-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 12px 16px;
            border-bottom: 1px solid #eee;
        }

        .quickdict-word {
            font-family: var(--font-primary);
            font-size: var(--font-size-large);
            font-weight: 600;
            color: #2c3e50;
        }

        .quickdict-close {
            background: none;
            border: none;
            font-size: 24px;
            color: #999;
            cursor: pointer;
            padding: 0;
            width: 24px;
            height: 24px;
            line-height: 1;
        }

        .quickdict-close:hover {
            color: #333;
        }

        .quickdict-loading,
        .quickdict-error {
            padding: 16px;
            text-align: center;
            color: #666;
        }

        .quickdict-error {
            color: #c62828;
        }

        .quickdict-definitions {
            max-height: 400px;
            overflow-y: auto;
            padding: 12px;
        }

        .quickdict-definition {
            margin-bottom: 12px;
            padding-bottom: 12px;
            border-bottom: 1px solid #f0f0f0;
        }

        .quickdict-definition:last-child {
            margin-bottom: 0;
            padding-bottom: 0;
            border-bottom: none;
        }

        .quickdict-pos {
            font-style: italic;
            color: #7f8c8d;
            font-size: 0.9em;
            margin-bottom: 4px;
        }

        .quickdict-text {
            color: #2c3e50;
        }

        /* Theme-specific styles loaded from themes.css */
        .theme-monospace {
            --font-primary: 'JetBrains Mono', 'Fira Code', 'SF Mono', Consolas, monospace;
            --font-secondary: 'JetBrains Mono', 'Fira Code', 'SF Mono', Consolas, monospace;
            --font-size-base: 14px;
            --font-size-large: 18px;
            --line-height: 1.5;
            --letter-spacing: 0.02em;
        }

        .theme-anthropic {
            --font-primary: 'Tiempos Text', Georgia, serif;
            --font-secondary: 'GT America', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            --font-size-base: 16px;
            --font-size-large: 20px;
            --line-height: 1.6;
            --letter-spacing: 0;
        }

        .theme-wikipedia {
            --font-primary: Georgia, 'Times New Roman', serif;
            --font-secondary: Georgia, 'Times New Roman', serif;
            --font-size-base: 16px;
            --font-size-large: 20px;
            --line-height: 1.65;
            --letter-spacing: 0;
        }

        .theme-sans {
            --font-primary: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            --font-secondary: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            --font-size-base: 15px;
            --font-size-large: 19px;
            --line-height: 1.55;
            --letter-spacing: 0;
        }
    `;
    document.head.appendChild(style);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
