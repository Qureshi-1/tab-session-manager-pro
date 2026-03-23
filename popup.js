/**
 * ============================================
 * Tab Session Manager Pro v1.1.0 - Main Logic
 * ============================================
 * 
 * Features:
 * - Session save/restore/delete/duplicate
 * - Freemium model (3 sessions free, unlimited pro)
 * - License key validation
 * - Dark mode toggle
 * - Session notes & tags (Pro features)
 * - Search & filter sessions
 * - Sort sessions
 * - Export/Import data
 * - Context menu integration
 * - Keyboard shortcuts
 */

// ============================================
// Configuration
// ============================================

const CONFIG = {
  FREE_SESSION_LIMIT: 3,
  LICENSE_PREFIX: 'TSM-PRO-',
  SECRET_KEY: 'BACKPORT_SECRET_2024',
  // TODO: Update this URL after creating your Gumroad product
  GUMROAD_PRODUCT_URL: 'https://gumroad.com/l/tab-session-manager-pro',
  GITHUB_URL: 'https://github.com/Qureshi-1/tab-session-manager-pro',
  VERSION: '1.1.0'
};

// Valid license patterns for offline verification
// Gumroad license keys will match one of these patterns
const VALID_LICENSE_PATTERNS = [
  /^TSM-PRO-[A-Z0-9]{4}-[A-Z0-9]{4}$/,
  /^BACKPORT-PRO-[0-9]{3,6}$/,
  /^GUMROAD-TSM-[A-Z0-9]{8}$/
];

// ============================================
// State Management
// ============================================

let state = {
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
};

let currentTags = [];
let editingSessionId = null;
let editTags = [];

// ============================================
// DOM Elements
// ============================================

const $ = id => document.getElementById(id);

const elements = {
  // Stats
  totalTabs: $('totalTabs'),
  sessionCount: $('sessionCount'),
  sessionLimit: $('sessionLimit'),
  proStatusBadge: $('proStatusBadge'),
  
  // Session Management
  sessionName: $('sessionName'),
  sessionNotes: $('sessionNotes'),
  saveSessionBtn: $('saveSessionBtn'),
  sessionsList: $('sessionsList'),
  
  // Tags
  tagsInput: $('tagsInput'),
  tagsList: $('tagsList'),
  
  // Dark Mode
  darkModeToggle: $('darkModeToggle'),
  darkModeProBadge: $('darkModeProBadge'),
  
  // Search & Filter
  searchInput: $('searchInput'),
  clearSearchBtn: $('clearSearchBtn'),
  sortBySelect: $('sortBySelect'),
  filterTagSelect: $('filterTagSelect'),
  
  // License
  upgradeSection: $('upgradeSection'),
  proActiveSection: $('proActiveSection'),
  licenseKeyInput: $('licenseKeyInput'),
  activateLicenseBtn: $('activateLicenseBtn'),
  deactivateLicenseBtn: $('deactivateLicenseBtn'),
  licenseMessage: $('licenseMessage'),
  activeLicenseKey: $('activeLicenseKey'),
  
  // Modals
  confirmModal: $('confirmModal'),
  modalTitle: $('modalTitle'),
  modalMessage: $('modalMessage'),
  modalIcon: $('modalIcon'),
  modalConfirmBtn: $('modalConfirmBtn'),
  modalCancelBtn: $('modalCancelBtn'),
  
  editModal: $('editModal'),
  editSessionName: $('editSessionName'),
  editSessionNotes: $('editSessionNotes'),
  editTagsInput: $('editTagsInput'),
  editTagsList: $('editTagsList'),
  editSaveBtn: $('editSaveBtn'),
  editCancelBtn: $('editCancelBtn'),
  
  settingsModal: $('settingsModal'),
  notificationsToggle: $('notificationsToggle'),
  confirmDeleteToggle: $('confirmDeleteToggle'),
  backgroundTabsToggle: $('backgroundTabsToggle'),
  autoSaveToggle: $('autoSaveToggle'),
  settingsCloseBtn: $('settingsCloseBtn'),
  
  // Quick Actions
  exportDataBtn: $('exportDataBtn'),
  importDataBtn: $('importDataBtn'),
  importFileInput: $('importFileInput'),
  openSettingsBtn: $('openSettingsBtn'),
  
  // Toast & Loading
  toast: $('toast'),
  loadingOverlay: $('loadingOverlay')
};

// ============================================
// Utility Functions
// ============================================

/**
 * Show toast notification
 */
function showToast(message, type = 'success') {
  if (!state.settings.notifications) return;
  
  elements.toast.textContent = message;
  elements.toast.className = `toast ${type} show`;
  
  setTimeout(() => {
    elements.toast.classList.remove('show');
  }, 3000);
}

/**
 * Show/hide loading overlay
 */
function setLoading(show) {
  elements.loadingOverlay.style.display = show ? 'flex' : 'none';
}

/**
 * Format date for display
 */
function formatDate(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  
  return date.toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
  });
}

/**
 * Format full date
 */
function formatFullDate(timestamp) {
  return new Date(timestamp).toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Validate license key
 */
function validateLicenseKey(key) {
  if (!key || typeof key !== 'string') return false;
  
  // Check patterns
  for (const pattern of VALID_LICENSE_PATTERNS) {
    if (pattern.test(key)) return true;
  }
  
  // Check custom prefix
  if (key.startsWith(CONFIG.LICENSE_PREFIX)) {
    const hash = key.substring(CONFIG.LICENSE_PREFIX.length);
    if (hash.length >= 4) return true;
  }
  
  return false;
}

/**
 * Mask license key for display
 */
function maskLicenseKey(key) {
  if (!key || key.length < 8) return '****';
  return key.substring(0, 4) + '****' + key.substring(key.length - 4);
}

/**
 * Escape HTML for security
 */
function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Generate unique ID
 */
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

/**
 * Debounce function
 */
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// ============================================
// Storage Functions
// ============================================

async function saveState() {
  try {
    await chrome.storage.local.set({
      sessions: state.sessions,
      isPro: state.isPro,
      licenseKey: state.licenseKey,
      darkMode: state.darkMode,
      settings: state.settings
    });
  } catch (error) {
    console.error('Error saving state:', error);
    showToast('Error saving data!', 'error');
  }
}

async function loadState() {
  try {
    const data = await chrome.storage.local.get([
      'sessions', 'isPro', 'licenseKey', 'darkMode', 'settings'
    ]);
    
    state.sessions = data.sessions || [];
    state.isPro = data.isPro || false;
    state.licenseKey = data.licenseKey || null;
    state.darkMode = data.darkMode || false;
    state.settings = { ...state.settings, ...data.settings };
    
  } catch (error) {
    console.error('Error loading state:', error);
    showToast('Error loading data!', 'error');
  }
}

// ============================================
// Tab Functions
// ============================================

async function getOpenTabsCount() {
  try {
    const tabs = await chrome.tabs.query({ currentWindow: true });
    return tabs.length;
  } catch {
    return 0;
  }
}

// ============================================
// Session Management Functions
// ============================================

async function saveCurrentSession(name, notes = '', tags = []) {
  try {
    // Freemium check
    if (!state.isPro && state.sessions.length >= CONFIG.FREE_SESSION_LIMIT) {
      showToast('Free limit reached! Upgrade to Pro for unlimited sessions.', 'warning');
      return false;
    }
    
    // Get all open tabs
    const tabs = await chrome.tabs.query({ currentWindow: true });
    
    if (tabs.length === 0) {
      showToast('No tabs to save!', 'error');
      return false;
    }
    
    // Filter out chrome:// and extension pages
    const validTabs = tabs.filter(tab => 
      tab.url && 
      !tab.url.startsWith('chrome://') && 
      !tab.url.startsWith('chrome-extension://')
    );
    
    if (validTabs.length === 0) {
      showToast('No valid tabs to save!', 'error');
      return false;
    }
    
    // Extract tab data
    const sessionTabs = validTabs.map(tab => ({
      url: tab.url,
      title: tab.title || 'Untitled',
      favIconUrl: tab.favIconUrl || null
    }));
    
    // Create session object
    const session = {
      id: generateId(),
      name: name.trim() || `Session ${state.sessions.length + 1}`,
      tabs: sessionTabs,
      tabCount: sessionTabs.length,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      notes: state.isPro ? notes.trim() : '',
      tags: state.isPro ? tags : []
    };
    
    // Add to state
    state.sessions.unshift(session);
    await saveState();
    
    showToast(`Saved "${session.name}" with ${sessionTabs.length} tabs!`, 'success');
    return true;
    
  } catch (error) {
    console.error('Error saving session:', error);
    showToast('Error saving session!', 'error');
    return false;
  }
}

async function restoreSession(sessionId) {
  try {
    const session = state.sessions.find(s => s.id === sessionId);
    
    if (!session) {
      showToast('Session not found!', 'error');
      return false;
    }
    
    setLoading(true);
    
    // Open all tabs
    for (const tab of session.tabs) {
      await chrome.tabs.create({
        url: tab.url,
        active: !state.settings.backgroundTabs
      });
    }
    
    setLoading(false);
    showToast(`Restored "${session.name}"!`, 'success');
    return true;
    
  } catch (error) {
    setLoading(false);
    console.error('Error restoring session:', error);
    showToast('Error restoring session!', 'error');
    return false;
  }
}

async function deleteSession(sessionId) {
  try {
    const index = state.sessions.findIndex(s => s.id === sessionId);
    
    if (index === -1) {
      showToast('Session not found!', 'error');
      return false;
    }
    
    const sessionName = state.sessions[index].name;
    state.sessions.splice(index, 1);
    await saveState();
    
    showToast(`Deleted "${sessionName}"!`, 'success');
    return true;
    
  } catch (error) {
    console.error('Error deleting session:', error);
    showToast('Error deleting session!', 'error');
    return false;
  }
}

async function duplicateSession(sessionId) {
  try {
    const session = state.sessions.find(s => s.id === sessionId);
    
    if (!session) return false;
    
    // Freemium check
    if (!state.isPro && state.sessions.length >= CONFIG.FREE_SESSION_LIMIT) {
      showToast('Free limit reached!', 'warning');
      return false;
    }
    
    const newSession = {
      ...session,
      id: generateId(),
      name: `${session.name} (Copy)`,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    
    state.sessions.unshift(newSession);
    await saveState();
    
    showToast(`Duplicated "${session.name}"!`, 'success');
    return true;
    
  } catch (error) {
    console.error('Error duplicating session:', error);
    return false;
  }
}

async function updateSession(sessionId, updates) {
  try {
    const session = state.sessions.find(s => s.id === sessionId);
    
    if (session) {
      Object.assign(session, updates, { updatedAt: Date.now() });
      await saveState();
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error updating session:', error);
    return false;
  }
}

// ============================================
// Search & Filter Functions
// ============================================

function getFilteredSessions() {
  const searchTerm = elements.searchInput.value.toLowerCase().trim();
  const sortBy = elements.sortBySelect.value;
  const filterTag = elements.filterTagSelect.value;
  
  let filtered = [...state.sessions];
  
  // Search filter
  if (searchTerm) {
    filtered = filtered.filter(s => 
      s.name.toLowerCase().includes(searchTerm) ||
      (s.notes && s.notes.toLowerCase().includes(searchTerm)) ||
      s.tabs.some(t => t.title.toLowerCase().includes(searchTerm) || t.url.toLowerCase().includes(searchTerm))
    );
  }
  
  // Tag filter
  if (filterTag) {
    filtered = filtered.filter(s => s.tags && s.tags.includes(filterTag));
  }
  
  // Sort
  switch (sortBy) {
    case 'newest':
      filtered.sort((a, b) => b.createdAt - a.createdAt);
      break;
    case 'oldest':
      filtered.sort((a, b) => a.createdAt - b.createdAt);
      break;
    case 'name-asc':
      filtered.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case 'name-desc':
      filtered.sort((a, b) => b.name.localeCompare(a.name));
      break;
    case 'tabs-most':
      filtered.sort((a, b) => b.tabCount - a.tabCount);
      break;
    case 'tabs-least':
      filtered.sort((a, b) => a.tabCount - b.tabCount);
      break;
  }
  
  return filtered;
}

function updateTagFilter() {
  const allTags = new Set();
  state.sessions.forEach(s => {
    if (s.tags) s.tags.forEach(t => allTags.add(t));
  });
  
  const currentValue = elements.filterTagSelect.value;
  elements.filterTagSelect.innerHTML = '<option value="">All Tags</option>' +
    [...allTags].map(tag => `<option value="${escapeHtml(tag)}">${escapeHtml(tag)}</option>`).join('');
  
  if (allTags.has(currentValue)) {
    elements.filterTagSelect.value = currentValue;
  }
}

// ============================================
// UI Rendering Functions
// ============================================

function renderSessionsList() {
  const sessions = getFilteredSessions();
  
  if (sessions.length === 0) {
    const hasSearch = elements.searchInput.value.trim();
    elements.sessionsList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">${hasSearch ? '🔍' : '📭'}</div>
        <p>${hasSearch ? 'No sessions found' : 'No sessions saved yet'}</p>
        <p class="empty-hint">${hasSearch ? 'Try a different search term' : 'Save your first session above!'}</p>
      </div>
    `;
    return;
  }
  
  elements.sessionsList.innerHTML = sessions.map(session => `
    <div class="session-card" data-id="${session.id}">
      <div class="session-header">
        <div class="session-info">
          <div class="session-title" title="${escapeHtml(session.name)}">${escapeHtml(session.name)}</div>
          <div class="session-meta">
            <span class="session-tabs-count">${session.tabCount} tabs</span>
            <span class="session-date" title="${formatFullDate(session.createdAt)}">${formatDate(session.createdAt)}</span>
          </div>
          ${session.tags && session.tags.length > 0 ? `
            <div class="session-tags">
              ${session.tags.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}
            </div>
          ` : ''}
        </div>
      </div>
      
      ${session.notes ? `
        <div class="session-notes-preview">${escapeHtml(session.notes)}</div>
      ` : ''}
      
      <div class="session-actions">
        <button class="btn btn-primary btn-restore" data-id="${session.id}" title="Restore session">
          🔄 Restore
        </button>
        <button class="btn btn-secondary btn-edit" data-id="${session.id}" title="Edit session">
          ✏️ Edit
        </button>
        <button class="btn btn-secondary btn-duplicate" data-id="${session.id}" title="Duplicate session">
          📋
        </button>
        <button class="btn btn-danger btn-delete" data-id="${session.id}" title="Delete session">
          🗑️
        </button>
      </div>
    </div>
  `).join('');
  
  attachSessionEventListeners();
}

function attachSessionEventListeners() {
  // Restore buttons
  document.querySelectorAll('.btn-restore').forEach(btn => {
    btn.addEventListener('click', async e => {
      e.stopPropagation();
      await restoreSession(btn.dataset.id);
    });
  });
  
  // Edit buttons
  document.querySelectorAll('.btn-edit').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      openEditModal(btn.dataset.id);
    });
  });
  
  // Duplicate buttons
  document.querySelectorAll('.btn-duplicate').forEach(btn => {
    btn.addEventListener('click', async e => {
      e.stopPropagation();
      const success = await duplicateSession(btn.dataset.id);
      if (success) {
        renderSessionsList();
        updateSessionCounter();
      }
    });
  });
  
  // Delete buttons
  document.querySelectorAll('.btn-delete').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      confirmDeleteSession(btn.dataset.id);
    });
  });
}

function updateSessionCounter() {
  elements.sessionCount.textContent = state.sessions.length;
  elements.sessionLimit.textContent = state.isPro ? '∞' : CONFIG.FREE_SESSION_LIMIT;
  
  if (state.isPro) {
    elements.proStatusBadge.innerHTML = '<span class="badge pro">PRO</span>';
  } else {
    elements.proStatusBadge.innerHTML = '<span class="badge free">FREE</span>';
  }
}

async function updateOpenTabsCount() {
  const count = await getOpenTabsCount();
  elements.totalTabs.textContent = count;
}

function updateProUI() {
  if (state.isPro) {
    elements.upgradeSection.style.display = 'none';
    elements.proActiveSection.style.display = 'block';
    elements.activeLicenseKey.textContent = maskLicenseKey(state.licenseKey);
    
    // Enable Pro features
    elements.darkModeToggle.disabled = false;
    elements.darkModeProBadge.style.display = 'none';
    elements.sessionNotes.disabled = false;
    elements.tagsInput.disabled = false;
    elements.autoSaveToggle.disabled = false;
    
    // Edit modal
    elements.editSessionNotes.disabled = false;
    elements.editTagsInput.disabled = false;
    
  } else {
    elements.upgradeSection.style.display = 'block';
    elements.proActiveSection.style.display = 'none';
    
    // Disable Pro features
    elements.darkModeToggle.disabled = true;
    elements.darkModeProBadge.style.display = 'inline';
    elements.sessionNotes.disabled = true;
    elements.tagsInput.disabled = true;
    elements.autoSaveToggle.disabled = true;
    
    // Edit modal
    elements.editSessionNotes.disabled = true;
    elements.editTagsInput.disabled = true;
  }
}

function updateDarkModeUI() {
  elements.darkModeToggle.checked = state.darkMode;
  document.body.classList.toggle('dark-mode', state.darkMode);
}

function updateSettingsUI() {
  elements.notificationsToggle.checked = state.settings.notifications;
  elements.confirmDeleteToggle.checked = state.settings.confirmDelete;
  elements.backgroundTabsToggle.checked = state.settings.backgroundTabs;
  elements.autoSaveToggle.checked = state.settings.autoSave;
}

// ============================================
// Tags Management
// ============================================

function addTag(tag, target = 'current') {
  const cleanTag = tag.trim().toLowerCase().substring(0, 20);
  
  if (!cleanTag) return;
  
  if (target === 'current') {
    if (!currentTags.includes(cleanTag)) {
      currentTags.push(cleanTag);
      renderCurrentTags();
    }
  } else {
    if (!editTags.includes(cleanTag)) {
      editTags.push(cleanTag);
      renderEditTags();
    }
  }
}

function removeTag(tag, target = 'current') {
  if (target === 'current') {
    currentTags = currentTags.filter(t => t !== tag);
    renderCurrentTags();
  } else {
    editTags = editTags.filter(t => t !== tag);
    renderEditTags();
  }
}

function renderCurrentTags() {
  elements.tagsList.innerHTML = currentTags.map(tag => `
    <span class="tag">
      ${escapeHtml(tag)}
      <span class="remove-tag" data-tag="${escapeHtml(tag)}" data-target="current">✕</span>
    </span>
  `).join('');
  
  // Add event listeners
  elements.tagsList.querySelectorAll('.remove-tag').forEach(btn => {
    btn.addEventListener('click', () => removeTag(btn.dataset.tag, 'current'));
  });
}

function renderEditTags() {
  elements.editTagsList.innerHTML = editTags.map(tag => `
    <span class="tag">
      ${escapeHtml(tag)}
      <span class="remove-tag" data-tag="${escapeHtml(tag)}" data-target="edit">✕</span>
    </span>
  `).join('');
  
  elements.editTagsList.querySelectorAll('.remove-tag').forEach(btn => {
    btn.addEventListener('click', () => removeTag(btn.dataset.tag, 'edit'));
  });
}

// ============================================
// Modal Functions
// ============================================

function showConfirmModal(title, message, icon, onConfirm) {
  elements.modalTitle.textContent = title;
  elements.modalMessage.textContent = message;
  elements.modalIcon.textContent = icon;
  elements.confirmModal.classList.add('show');
  
  elements.modalConfirmBtn.onclick = async () => {
    elements.confirmModal.classList.remove('show');
    await onConfirm();
  };
}

function closeConfirmModal() {
  elements.confirmModal.classList.remove('show');
}

function openEditModal(sessionId) {
  const session = state.sessions.find(s => s.id === sessionId);
  
  if (!session) return;
  
  editingSessionId = sessionId;
  elements.editSessionName.value = session.name;
  elements.editSessionNotes.value = session.notes || '';
  editTags = [...(session.tags || [])];
  renderEditTags();
  
  elements.editModal.classList.add('show');
}

function closeEditModal() {
  elements.editModal.classList.remove('show');
  editingSessionId = null;
  editTags = [];
}

function openSettingsModal() {
  updateSettingsUI();
  elements.settingsModal.classList.add('show');
}

function closeSettingsModal() {
  elements.settingsModal.classList.remove('show');
}

function confirmDeleteSession(sessionId) {
  const session = state.sessions.find(s => s.id === sessionId);
  
  if (!session) return;
  
  if (state.settings.confirmDelete) {
    showConfirmModal(
      'Delete Session',
      `Are you sure you want to delete "${session.name}"? This action cannot be undone.`,
      '⚠️',
      async () => {
        const success = await deleteSession(sessionId);
        if (success) {
          renderSessionsList();
          updateSessionCounter();
          updateTagFilter();
        }
      }
    );
  } else {
    deleteSession(sessionId).then(success => {
      if (success) {
        renderSessionsList();
        updateSessionCounter();
        updateTagFilter();
      }
    });
  }
}

// ============================================
// License Management
// ============================================

async function activateLicense(key) {
  if (!validateLicenseKey(key)) {
    elements.licenseMessage.textContent = '❌ Invalid license key format!';
    elements.licenseMessage.className = 'license-message error';
    showToast('Invalid license key!', 'error');
    return false;
  }
  
  state.isPro = true;
  state.licenseKey = key;
  await saveState();
  
  elements.licenseMessage.textContent = '✅ License activated!';
  elements.licenseMessage.className = 'license-message success';
  showToast('Pro activated! 🎉', 'success');
  
  updateProUI();
  updateSessionCounter();
  
  return true;
}

async function deactivateLicense() {
  showConfirmModal(
    'Deactivate License',
    'Are you sure you want to deactivate your Pro license?',
    '⚠️',
    async () => {
      state.isPro = false;
      state.licenseKey = null;
      state.darkMode = false;
      await saveState();
      
      showToast('License deactivated!', 'info');
      
      updateProUI();
      updateDarkModeUI();
      updateSessionCounter();
      
      elements.licenseKeyInput.value = '';
      elements.licenseMessage.textContent = '';
    }
  );
}

// ============================================
// Export/Import Functions
// ============================================

function exportData() {
  const exportData = {
    version: CONFIG.VERSION,
    exportDate: new Date().toISOString(),
    sessions: state.sessions,
    isPro: state.isPro,
    licenseKey: state.licenseKey,
    darkMode: state.darkMode,
    settings: state.settings
  };
  
  const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `tab-session-manager-backup-${Date.now()}.json`;
  a.click();
  
  URL.revokeObjectURL(url);
  showToast('Data exported!', 'success');
}

async function importData(file) {
  try {
    setLoading(true);
    
    const text = await file.text();
    const data = JSON.parse(text);
    
    if (!data.sessions || !Array.isArray(data.sessions)) {
      throw new Error('Invalid backup file');
    }
    
    state.sessions = data.sessions;
    
    if (data.isPro && data.licenseKey && validateLicenseKey(data.licenseKey)) {
      state.isPro = true;
      state.licenseKey = data.licenseKey;
    }
    
    if (typeof data.darkMode === 'boolean') {
      state.darkMode = data.darkMode;
    }
    
    if (data.settings) {
      state.settings = { ...state.settings, ...data.settings };
    }
    
    await saveState();
    
    renderSessionsList();
    updateSessionCounter();
    updateProUI();
    updateDarkModeUI();
    updateTagFilter();
    
    setLoading(false);
    showToast(`Imported ${state.sessions.length} sessions!`, 'success');
    
  } catch (error) {
    setLoading(false);
    console.error('Import error:', error);
    showToast('Error importing data!', 'error');
  }
}

// ============================================
// Event Listeners Setup
// ============================================

function setupEventListeners() {
  // Save Session
  elements.saveSessionBtn.addEventListener('click', async () => {
    const name = elements.sessionName.value;
    const notes = elements.sessionNotes.value;
    
    const success = await saveCurrentSession(name, notes, currentTags);
    
    if (success) {
      elements.sessionName.value = '';
      elements.sessionNotes.value = '';
      currentTags = [];
      renderCurrentTags();
      renderSessionsList();
      updateSessionCounter();
      updateTagFilter();
    }
  });
  
  elements.sessionName.addEventListener('keypress', e => {
    if (e.key === 'Enter') elements.saveSessionBtn.click();
  });
  
  // Tags input
  elements.tagsInput.addEventListener('keypress', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag(elements.tagsInput.value, 'current');
      elements.tagsInput.value = '';
    }
  });
  
  elements.editTagsInput.addEventListener('keypress', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag(elements.editTagsInput.value, 'edit');
      elements.editTagsInput.value = '';
    }
  });
  
  // Dark Mode
  elements.darkModeToggle.addEventListener('change', async e => {
    if (!state.isPro) {
      e.target.checked = false;
      showToast('Dark mode is a Pro feature!', 'warning');
      return;
    }
    
    state.darkMode = e.target.checked;
    await saveState();
    updateDarkModeUI();
    showToast(`Dark mode ${state.darkMode ? 'enabled' : 'disabled'}!`, 'info');
  });
  
  // Search
  elements.searchInput.addEventListener('input', debounce(() => {
    elements.clearSearchBtn.style.display = elements.searchInput.value ? 'block' : 'none';
    renderSessionsList();
  }, 200));
  
  elements.clearSearchBtn.addEventListener('click', () => {
    elements.searchInput.value = '';
    elements.clearSearchBtn.style.display = 'none';
    renderSessionsList();
  });
  
  // Sort & Filter
  elements.sortBySelect.addEventListener('change', renderSessionsList);
  elements.filterTagSelect.addEventListener('change', renderSessionsList);
  
  // License
  elements.activateLicenseBtn.addEventListener('click', async () => {
    const key = elements.licenseKeyInput.value.trim();
    if (!key) {
      elements.licenseMessage.textContent = 'Please enter a license key!';
      elements.licenseMessage.className = 'license-message error';
      return;
    }
    await activateLicense(key);
  });
  
  elements.licenseKeyInput.addEventListener('keypress', e => {
    if (e.key === 'Enter') elements.activateLicenseBtn.click();
  });
  
  elements.deactivateLicenseBtn.addEventListener('click', deactivateLicense);
  
  // Modals
  elements.modalCancelBtn.addEventListener('click', closeConfirmModal);
  elements.confirmModal.addEventListener('click', e => {
    if (e.target === elements.confirmModal) closeConfirmModal();
  });
  
  elements.editCancelBtn.addEventListener('click', closeEditModal);
  elements.editSaveBtn.addEventListener('click', async () => {
    if (editingSessionId) {
      await updateSession(editingSessionId, {
        name: elements.editSessionName.value.trim(),
        notes: elements.editSessionNotes.value.trim(),
        tags: editTags
      });
      showToast('Session updated!', 'success');
      closeEditModal();
      renderSessionsList();
      updateTagFilter();
    }
  });
  elements.editModal.addEventListener('click', e => {
    if (e.target === elements.editModal) closeEditModal();
  });
  
  elements.openSettingsBtn.addEventListener('click', openSettingsModal);
  elements.settingsCloseBtn.addEventListener('click', closeSettingsModal);
  elements.settingsModal.addEventListener('click', e => {
    if (e.target === elements.settingsModal) closeSettingsModal();
  });
  
  // Settings toggles
  elements.notificationsToggle.addEventListener('change', async e => {
    state.settings.notifications = e.target.checked;
    await saveState();
  });
  
  elements.confirmDeleteToggle.addEventListener('change', async e => {
    state.settings.confirmDelete = e.target.checked;
    await saveState();
  });
  
  elements.backgroundTabsToggle.addEventListener('change', async e => {
    state.settings.backgroundTabs = e.target.checked;
    await saveState();
  });
  
  elements.autoSaveToggle.addEventListener('change', async e => {
    if (!state.isPro) {
      e.target.checked = false;
      showToast('Auto-save is a Pro feature!', 'warning');
      return;
    }
    state.settings.autoSave = e.target.checked;
    await saveState();
  });
  
  // Export/Import
  elements.exportDataBtn.addEventListener('click', e => {
    e.preventDefault();
    exportData();
  });
  
  elements.importDataBtn.addEventListener('click', e => {
    e.preventDefault();
    elements.importFileInput.click();
  });
  
  elements.importFileInput.addEventListener('change', async e => {
    const file = e.target.files[0];
    if (file) await importData(file);
    e.target.value = '';
  });
  
  // Footer links - Rate Us and Report Bug
  $('rateUsBtn')?.addEventListener('click', e => {
    e.preventDefault();
    // TODO: Update this URL after publishing to Chrome Web Store
    // Format: https://chrome.google.com/webstore/detail/EXTENSION_ID/reviews
    chrome.tabs.create({ url: 'https://chrome.google.com/webstore/detail/tab-session-manager-pro/reviews' });
  });
  
  $('reportBugBtn')?.addEventListener('click', e => {
    e.preventDefault();
    chrome.tabs.create({ url: 'https://github.com/Qureshi-1/tab-session-manager-pro/issues' });
  });
  
  // Keyboard shortcuts in popup
  document.addEventListener('keydown', e => {
    // Escape to close modals
    if (e.key === 'Escape') {
      closeConfirmModal();
      closeEditModal();
      closeSettingsModal();
    }
    
    // Ctrl+S to save
    if (e.ctrlKey && e.key === 's') {
      e.preventDefault();
      elements.saveSessionBtn.click();
    }
  });
}

// ============================================
// Initialization
// ============================================

async function init() {
  await loadState();
  
  setupEventListeners();
  renderSessionsList();
  updateSessionCounter();
  updateOpenTabsCount();
  updateProUI();
  updateDarkModeUI();
  updateTagFilter();
  
  console.log(`Tab Session Manager Pro v${CONFIG.VERSION} initialized!`);
  console.log(`Sessions: ${state.sessions.length}, Pro: ${state.isPro}`);
}

document.addEventListener('DOMContentLoaded', init);
