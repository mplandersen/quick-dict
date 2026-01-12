console.log("Chrome extension go?");

 window.addEventListener('mouseup', wordSelection);

 function wordSelection() {
    console.log('word selected');
    let selectedText = window.getSelection().toString();
    console.log(selectedText);
    if (selectedText.length > 0) {
        let message = {
            text: selectedText
        };
        chrome.runtime.sendMessage(message);
    };
 };