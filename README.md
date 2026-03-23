# 🚀 Tab Session Manager Pro

<div align="center">
  <img src="icons/icon128.png" alt="Tab Session Manager Pro Logo" width="128" height="128">
  
  <p><strong>A powerful Chrome extension to save, manage, and restore browser sessions</strong></p>
  
  <p>
    <a href="#features">Features</a> •
    <a href="#installation">Installation</a> •
    <a href="#usage">Usage</a> •
    <a href="#pro-features">Pro Features</a> •
    <a href="#development">Development</a>
  </p>
  
  <p>
    <img src="https://img.shields.io/badge/version-1.1.0-blue.svg" alt="Version">
    <img src="https://img.shields.io/badge/license-MIT-green.svg" alt="License">
    <img src="https://img.shields.io/badge/chrome-v88+-yellow.svg" alt="Chrome Version">
  </p>
</div>

---

## ✨ Features

### 🆓 Free Version
| Feature | Description |
|---------|-------------|
| 💾 **Save Sessions** | Save all open tabs with one click |
| ✏️ **Custom Names** | Name your sessions (Work, Shopping, Research) |
| 🔄 **Restore Sessions** | Open all tabs from a saved session instantly |
| 🗑️ **Delete Sessions** | Remove unwanted sessions easily |
| 📤 **Export/Import** | Backup and restore your session data |
| 🔍 **Search** | Search through saved sessions |
| 📊 **Sort & Filter** | Sort by date, name, tabs count |
| 📋 **Duplicate** | Copy sessions with one click |
| ⌨️ **Keyboard Shortcuts** | Ctrl+Shift+S to save, Ctrl+Shift+R to restore |
| 📌 **Context Menu** | Right-click to save sessions |

**Free Limit:** Up to 3 sessions

### ⭐ Pro Version ($9 One-time)
| Feature | Description |
|---------|-------------|
| ♾️ **Unlimited Sessions** | Save as many sessions as you need |
| 🌙 **Dark Mode** | Eye-friendly dark theme |
| 📝 **Session Notes** | Add notes to each session |
| 🏷️ **Session Tags** | Organize sessions with tags |
| ⚡ **Auto-save** | Automatically save sessions |
| 🎧 **Priority Support** | Fast customer support |

---

## 📦 Installation

### From Chrome Web Store
*Coming soon...*

### From Source (Developer Mode)

1. **Clone the repository**
   ```bash
   git clone https://github.com/Qureshi-1/tab-session-manager-pro.git
   cd tab-session-manager-pro
   ```

2. **Open Chrome Extensions**
   - Navigate to `chrome://extensions`
   - Enable **Developer mode** (top-right toggle)

3. **Load the extension**
   - Click **"Load unpacked"**
   - Select the `tab-session-manager-pro` folder

4. **Done!** 🎉
   - The extension icon will appear in your toolbar

---

## 🎮 Usage

### Saving a Session
1. Click the extension icon
2. Enter a session name (optional)
3. Add tags and notes (Pro feature)
4. Click **"Save"** or press `Ctrl+Enter`

### Restoring a Session
1. Find your session in the list
2. Click the **"🔄 Restore"** button
3. All tabs will open in new tabs

### Quick Save (Keyboard Shortcut)
- Press `Ctrl+Shift+S` (Mac: `Cmd+Shift+S`)
- Session saves automatically with timestamp name

### Context Menu
- Right-click anywhere on a page
- Select **"Save Current Session"**
- Or **"Save Current Tab Only"**

### Search & Filter
- Use the search box to find sessions
- Sort by newest, oldest, name, or tab count
- Filter by tags (Pro feature)

---

## 🔐 Pro Activation

### Getting a License
1. Visit [Gumroad](https://gumroad.com/l/tab-session-manager-pro)
2. Purchase Pro license ($9 one-time)
3. Receive license key via email

### Activating Pro
1. Open extension popup
2. Scroll to "Upgrade to Pro" section
3. Enter your license key
4. Click **"Activate"**

### License Format
```
TSM-PRO-XXXX-XXXX
BACKPORT-PRO-XXXXXX
GUMROAD-TSM-XXXXXXXX
```

### Test Keys (Development)
```
TSM-PRO-TEST-1234
BACKPORT-PRO-123456
GUMROAD-TSM-TESTTEST
```

---

## 📁 Project Structure

```
tab-session-manager-pro/
├── manifest.json          # Extension manifest (v3)
├── popup.html             # Main popup UI
├── popup.js               # Application logic
├── styles.css             # Styling with dark mode
├── background.js          # Service worker
├── icons/
│   ├── icon16.png         # 16x16 icon
│   ├── icon48.png         # 48x48 icon
│   └── icon128.png        # 128x128 icon
├── .gitignore
├── LICENSE                # MIT License
└── README.md
```

---

## 🛠️ Development

### Prerequisites
- Google Chrome (v88+)
- Git

### Local Development
```bash
# Clone repository
git clone https://github.com/Qureshi-1/tab-session-manager-pro.git

# Navigate to folder
cd tab-session-manager-pro

# Load in Chrome
# 1. Go to chrome://extensions
# 2. Enable Developer mode
# 3. Click "Load unpacked"
# 4. Select this folder
```

### Making Changes
1. Edit source files
2. Go to `chrome://extensions`
3. Click refresh icon on the extension
4. Test your changes

### Building for Distribution
```bash
# Create zip file
zip -r tab-session-manager-pro.zip . -x "*.git*" -x "*.DS_Store"
```

---

## 🔧 Technical Details

### Permissions Used
| Permission | Purpose |
|------------|---------|
| `tabs` | Read tab URLs and titles |
| `storage` | Save sessions locally |
| `contextMenus` | Right-click menu options |

### Data Storage
All data stored in `chrome.storage.local`:
```json
{
  "sessions": [...],
  "isPro": false,
  "licenseKey": null,
  "darkMode": false,
  "settings": {...}
}
```

### Keyboard Shortcuts
| Shortcut | Action |
|----------|--------|
| `Ctrl+Shift+S` | Quick save session |
| `Ctrl+Shift+R` | Restore last session |

---

## 🗺️ Roadmap

- [ ] Cloud sync
- [ ] Session groups
- [ ] Tab deduplication
- [ ] Session scheduling
- [ ] Import from other session managers
- [ ] Firefox support
- [ ] Edge support

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 💬 Support

- **Bug Reports:** [GitHub Issues](https://github.com/Qureshi-1/tab-session-manager-pro/issues)
- **Feature Requests:** [GitHub Discussions](https://github.com/Qureshi-1/tab-session-manager-pro/discussions)
- **Email:** support@example.com

---

## 🙏 Acknowledgments

- Chrome Extensions Documentation
- Open Source Community
- All contributors and users

---

<div align="center">
  <p>Made with ❤️ by <a href="https://github.com/Qureshi-1">Qureshi-1</a></p>
  <p>⭐ Star this repo if you find it useful!</p>
</div>
