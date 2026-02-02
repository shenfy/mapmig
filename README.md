# Google Maps Importer

A powerful Electron application designed to help you migrate your "Saved Places" from one Google account to another. Since Google doesn't provide a direct "Import" feature for Maps, this tool automates the manual process of starring places in your new account using a built-in automation engine.

![App Screenshot](resources/screenshot.png) *(Note: Add your own screenshot here before publishing!)*

## ✨ Features

- **📂 Google Takeout Integration**: Directly parse your `Saved Places.json` file.
- **🤖 Autonomous Migration**: A "Start Full Automation" mode that automatically clicks "Save" and selects "Starred places" for every item in your list.
- **⏱️ Human-like Interaction**: Built-in delays and intelligent DOM detection to simulate human behavior and avoid trigger-happy bot detection.
- **💾 Progress Persistence**: Automatically saves your position so you can process large lists over multiple sessions.
- **🌓 Modern UI**: Sleek dark-mode interface with progress tracking and navigation controls.
- **🔄 Account Switching**: Easily clear sessions and switch between destination accounts.

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher)
- npm (included with Node.js)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/google-maps-importer.git
   cd google-maps-importer
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

### Development

Run the app in development mode:
```bash
npm run dev
```

### Building for Production

Create a production-ready installer for your OS:
```bash
# Windows
npm run build:win

# macOS
npm run build:mac

# Linux
npm run build:linux
```

## 🛠️ How to Use

1. **Export**: Go to [Google Takeout](https://takeout.google.com/) and export only "Maps (your places)".
2. **Load**: Launch this app and select the `Saved Places.json` file.
3. **Login**: In the built-in map view, log into your **new** Google account.
4. **Automate**: 
   - Click the **"Start Full Automation"** button.
   - The app will automatically navigate to each place, click "Save", and add it to your "Starred places" list.
   - You can pause/stop at any time.

## 🛡️ Privacy & Security

- All processing happens **locally** on your machine.
- Your Google credentials are never handled by the app's code; they are managed solely by Electron's secure webview.
- No data is sent to external servers other than directly to Google Maps.

## 📄 License

MIT
