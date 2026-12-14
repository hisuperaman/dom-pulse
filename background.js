// Keeps a per-tab click counter on the toolbar badge.
const counts = {};

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg?.type !== 'clicked' || !sender.tab) return;
  const id = sender.tab.id;
  counts[id] = (counts[id] || 0) + msg.count;
  const n = counts[id];
  chrome.action.setBadgeBackgroundColor({ tabId: id, color: '#0891b2' });
  chrome.action.setBadgeText({ tabId: id, text: n > 999 ? '999+' : String(n) });
});

chrome.tabs.onUpdated.addListener((id, info) => {
  if (info.status === 'loading') {
    delete counts[id];
    chrome.action.setBadgeText({ tabId: id, text: '' });
  }
});
chrome.tabs.onRemoved.addListener((id) => delete counts[id]);
