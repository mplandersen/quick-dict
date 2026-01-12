// Load saved API key and typography theme when page opens
document.addEventListener('DOMContentLoaded', function() {
    chrome.storage.sync.get(['wordnikApiKey', 'typographyTheme'], function(result) {
        if (chrome.runtime.lastError) {
            console.error('Error loading settings:', chrome.runtime.lastError);
            return;
        }
        if (result.wordnikApiKey) {
            document.getElementById('apiKey').value = result.wordnikApiKey;
        }
        if (result.typographyTheme) {
            document.getElementById('typographyTheme').value = result.typographyTheme;
        } else {
            // Set default theme
            document.getElementById('typographyTheme').value = 'monospace';
        }
    });
});

// Save API key and typography theme when button clicked
document.getElementById('saveButton').addEventListener('click', function() {
    const apiKey = document.getElementById('apiKey').value.trim();
    const typographyTheme = document.getElementById('typographyTheme').value;

    if (!apiKey) {
        showStatus('Please enter an API key', false);
        return;
    }

    chrome.storage.sync.set({
        wordnikApiKey: apiKey,
        typographyTheme: typographyTheme
    }, function() {
        if (chrome.runtime.lastError) {
            showStatus('Error saving settings: ' + chrome.runtime.lastError.message, false);
            return;
        }
        showStatus('Settings saved successfully!', true);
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
