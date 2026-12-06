chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'translate-to-darija',
      title: 'Translate "%s" to Darija',
      contexts: ['selection'],
    });
  });

  // Clicking the extension icon in Chrome toolbar also opens the side panel
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== 'translate-to-darija' || !info.selectionText) return;

  // Must be called immediately inside the click event (Chrome user-gesture rule)
  chrome.sidePanel.open({ windowId: tab.windowId });

  chrome.storage.local.set({
    pendingTranslation: {
      text: info.selectionText.trim(),
      timestamp: Date.now(),
    },
  });
});