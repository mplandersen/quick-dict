// Load saved API key when page opens
document.addEventListener('DOMContentLoaded', function() {
    chrome.storage.sync.get(['wordnikApiKey'], function(result) {
        if (chrome.runtime.lastError) {
            console.error('Error loading API key:', chrome.runtime.lastError);
            return;
        }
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
        if (chrome.runtime.lastError) {
            showStatus('Error saving API key: ' + chrome.runtime.lastError.message, false);
            return;
        }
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
