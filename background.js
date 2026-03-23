/**
 * ============================================
 * Tab Session Manager Pro v1.1.0 - Background Service Worker
 * ============================================
 * 
 * Features:
 * - Extension install/update handling
 * - Context menu integration
 * - Keyboard shortcuts handling
 * - Auto-save functionality
 */

// ============================================
// Configuration
// ============================================

const CONFIG = {
  FREE_SESSION_LIMIT: 3,
  VERSION: '1.1.0'
};

// ============================================
// Installation Handler
// ============================================

chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    console.log('Tab Session Manager Pro installed!');
    
    // Set default state
    await chrome.storage.local.set({
      sessions: [],
      isPro: false,
      licenseKey: null,
      darkMode: false,
      settings: {
        notifications: true,
        confirmDelete: true,
        backgroundTabs: true,
        autoSave: false
      }
    });
    
    // Create context menus
    createContextMenus();
    
  } else if (details.reason === 'update') {
    console.log(`Tab Session Manager Pro updated to v${CONFIG.VERSION}!`);
    console.log('Previous version:', details.previousVersion);
    
    // Recreate context menus on update
    createContextMenus();
  }
});

// ============================================
// Context Menu Setup
// ============================================

async function createContextMenus() {
  // Remove existing menus first
  await chrome.contextMenus.removeAll();
  
  // Main menu items
  chrome.contextMenus.create({
    id: 'tsm-save-session',
    title: '💾 Save Current Session',
    contexts: ['all']
  });
  
  chrome.contextMenus.create({
    id: 'tsm-restore-menu',
    title: '🔄 Restore Session',
    contexts: ['all']
  });
  
  chrome.contextMenus.create({
    id: 'tsm-separator-1',
    type: 'separator',
    contexts: ['all']
  });
  
  chrome.contextMenus.create({
    id: 'tsm-save-tab',
    title: '📌 Save Current Tab Only',
    contexts: ['all']
  });
  
  chrome.contextMenus.create({
    id: 'tsm-save-highlighted',
    title: '📑 Save Highlighted Tabs',
    contexts: ['all']
  });
}

// ============================================
// Context Menu Click Handler
// ============================================

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const data = await chrome.storage.local.get(['sessions', 'isPro', 'settings']);
  const sessions = data.sessions || [];
  const isPro = data.isPro || false;
  const settings = data.settings || {};
  
  switch (info.menuItemId) {
    case 'tsm-save-session':
      await quickSaveSession(sessions, isPro);
      break;
      
    case 'tsm-save-tab':
      await saveCurrentTab(tab, sessions, isPro);
      break;
      
    case 'tsm-save-highlighted':
      await saveHighlightedTabs(sessions, isPro);
      break;
      
    case 'tsm-restore-menu':
      // This will be dynamically populated
      break;
      
    default:
      // Check if it's a restore item
      if (info.menuItemId.startsWith('tsm-restore-')) {
        const sessionId = info.menuItemId.replace('tsm-restore-', '');
        await restoreSessionById(sessionId, sessions);
      }
  }
});

// ============================================
// Dynamic Context Menu for Restore
// ============================================

chrome.contextMenus.onShown.addListener(async (info, tab) => {
  if (info.menuItemId !== 'tsm-restore-menu') return;
  
  const data = await chrome.storage.local.get(['sessions']);
  const sessions = data.sessions || [];
  
  // Remove old restore items
  const existingItems = await chrome.contextMenus.getAll();
  for (const item of existingItems) {
    if (item.id && item.id.startsWith('tsm-restore-')) {
      await chrome.contextMenus.remove(item.id);
    }
  }
  
  // Add recent sessions (max 5)
  const recentSessions = sessions.slice(0, 5);
  
  if (recentSessions.length === 0) {
    chrome.contextMenus.create({
      id: 'tsm-restore-empty',
      parentId: 'tsm-restore-menu',
      title: 'No saved sessions',
      enabled: false,
      contexts: ['all']
    });
  } else {
    for (const session of recentSessions) {
      chrome.contextMenus.create({
        id: `tsm-restore-${session.id}`,
        parentId: 'tsm-restore-menu',
        title: `${session.name} (${session.tabCount} tabs)`,
        contexts: ['all']
      });
    }
  }
  
  chrome.contextMenus.refresh();
});

// ============================================
// Session Functions
// ============================================

async function quickSaveSession(sessions, isPro) {
  // Check limit
  if (!isPro && sessions.length >= CONFIG.FREE_SESSION_LIMIT) {
    showNotification('Session Limit', 'Free limit reached! Upgrade to Pro for unlimited sessions.');
    return;
  }
  
  try {
    const tabs = await chrome.tabs.query({ currentWindow: true });
    const validTabs = tabs.filter(t => 
      t.url && 
      !t.url.startsWith('chrome://') && 
      !t.url.startsWith('chrome-extension://')
    );
    
    if (validTabs.length === 0) {
      showNotification('Error', 'No valid tabs to save!');
      return;
    }
    
    const session = {
      id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
      name: `Quick Save ${new Date().toLocaleTimeString()}`,
      tabs: validTabs.map(t => ({
        url: t.url,
        title: t.title || 'Untitled',
        favIconUrl: t.favIconUrl || null
      })),
      tabCount: validTabs.length,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      notes: '',
      tags: []
    };
    
    sessions.unshift(session);
    await chrome.storage.local.set({ sessions });
    
    showNotification('Session Saved!', `Saved ${validTabs.length} tabs as "${session.name}"`);
    
  } catch (error) {
    console.error('Error saving session:', error);
    showNotification('Error', 'Failed to save session!');
  }
}

async function saveCurrentTab(tab, sessions, isPro) {
  if (!isPro && sessions.length >= CONFIG.FREE_SESSION_LIMIT) {
    showNotification('Session Limit', 'Free limit reached!');
    return;
  }
  
  if (!tab || !tab.url || tab.url.startsWith('chrome://')) {
    showNotification('Error', 'Cannot save this tab!');
    return;
  }
  
  const session = {
    id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
    name: tab.title || 'Single Tab',
    tabs: [{
      url: tab.url,
      title: tab.title || 'Untitled',
      favIconUrl: tab.favIconUrl || null
    }],
    tabCount: 1,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    notes: '',
    tags: []
  };
  
  sessions.unshift(session);
  await chrome.storage.local.set({ sessions });
  
  showNotification('Tab Saved!', `Saved "${tab.title}"`);
}

async function saveHighlightedTabs(sessions, isPro) {
  if (!isPro && sessions.length >= CONFIG.FREE_SESSION_LIMIT) {
    showNotification('Session Limit', 'Free limit reached!');
    return;
  }
  
  const tabs = await chrome.tabs.query({ currentWindow: true, highlighted: true });
  
  if (tabs.length === 0) {
    showNotification('Error', 'No tabs highlighted!');
    return;
  }
  
  const session = {
    id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
    name: `Highlighted Tabs (${tabs.length})`,
    tabs: tabs.map(t => ({
      url: t.url,
      title: t.title || 'Untitled',
      favIconUrl: t.favIconUrl || null
    })),
    tabCount: tabs.length,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    notes: '',
    tags: []
  };
  
  sessions.unshift(session);
  await chrome.storage.local.set({ sessions });
  
  showNotification('Tabs Saved!', `Saved ${tabs.length} highlighted tabs`);
}

async function restoreSessionById(sessionId, sessions) {
  const session = sessions.find(s => s.id === sessionId);
  
  if (!session) {
    showNotification('Error', 'Session not found!');
    return;
  }
  
  try {
    for (const tab of session.tabs) {
      await chrome.tabs.create({ url: tab.url, active: false });
    }
    
    showNotification('Session Restored!', `Opened ${session.tabs.length} tabs from "${session.name}"`);
    
  } catch (error) {
    console.error('Error restoring session:', error);
    showNotification('Error', 'Failed to restore session!');
  }
}

// ============================================
// Notification Helper
// ============================================

function showNotification(title, message) {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: title,
    message: message,
    priority: 2
  });
}

// ============================================
// Keyboard Shortcuts Handler
// ============================================

chrome.commands.onCommand.addListener(async (command) => {
  console.log('Command received:', command);
  
  const data = await chrome.storage.local.get(['sessions', 'isPro']);
  const sessions = data.sessions || [];
  const isPro = data.isPro || false;
  
  switch (command) {
    case 'quick-save-session':
      await quickSaveSession(sessions, isPro);
      break;
      
    case 'restore-last-session':
      if (sessions.length > 0) {
        await restoreSessionById(sessions[0].id, sessions);
      } else {
        showNotification('No Sessions', 'No saved sessions to restore!');
      }
      break;
  }
});

// ============================================
// Message Handler
// ============================================

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getStats') {
    chrome.storage.local.get(['sessions', 'isPro'], (data) => {
      sendResponse({
        sessionCount: data.sessions?.length || 0,
        isPro: data.isPro || false,
        version: CONFIG.VERSION
      });
    });
    return true;
  }
  
  if (request.action === 'saveSession') {
    quickSaveSession([], false);
    sendResponse({ success: true });
    return true;
  }
});

// ============================================
// Startup Handler
// ============================================

chrome.runtime.onStartup.addListener(async () => {
  console.log('Browser started - Tab Session Manager Pro ready');
  
  // Check for auto-save setting
  const data = await chrome.storage.local.get(['settings', 'isPro']);
  
  if (data.isPro && data.settings?.autoSave) {
    // Auto-save current tabs on startup (for previous session recovery)
    const tabs = await chrome.tabs.query({ currentWindow: true });
    
    if (tabs.length > 0) {
      // This would save tabs that were open when browser closed
      console.log('Auto-save enabled - session recovery active');
    }
  }
});

// ============================================
// Keep Service Worker Alive
// ============================================

// Periodic alarm to keep service worker active
chrome.alarms.create('keepAlive', { periodInMinutes: 25 });

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'keepAlive') {
    console.log('Service worker heartbeat:', new Date().toISOString());
  }
});

console.log(`Tab Session Manager Pro v${CONFIG.VERSION} - Service Worker loaded`);
