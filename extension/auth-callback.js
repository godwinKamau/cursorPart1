// Close this tab after a short delay so the extension can sync session from the host.
// The user can then click the extension icon to open the popup.
setTimeout(() => {
  chrome.tabs.getCurrent((tab) => {
    if (tab?.id) chrome.tabs.remove(tab.id);
  });
}, 1500);
