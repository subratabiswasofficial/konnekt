# ⚡ Konnekt — Secure & Modern Web Terminal

Konnekt is a modern, responsive Web Terminal application built with **Node.js** and **Express**, allowing secure access to a local host machine's command shell directly from any web browser.

Featuring a sleek, developer-centric, glassmorphic layout, Konnekt has been heavily optimized for mobile safari/chrome browsers, ensuring a smooth command-line experience on desktop, tablet, and phone screen viewports.

---

## ✨ Features

*   **🔒 Strict Authentication Gate**: Spawns terminal processes *only* after validating access keys via Socket.io. No unauthenticated sessions are allowed.
*   **🛡️ Localhost Binding Restriction**: Binds exclusively to `127.0.0.1` (localhost) by default to prevent accidental exposure to external networks.
*   **📱 Phone & Tablet Optimized**:
    *   **iOS Keychain Bypass Hack**: Avoids annoying system password recommendations or autocomplete overlays on the terminal input using dynamically-managed non-semantic elements and `autocomplete="one-time-code"`.
    *   **Anti-Zoom Viewport Lock**: Prevents iOS from zooming in and distorting the page when input fields are tapped.
    *   **Fixed Viewport Height**: Leverages the `window.visualViewport` API to lock the wrapper height and prevent scroll bouncing when virtual keyboards slide open.
*   **🎨 Custom Themes & Fonts**: Switch on-the-fly between developers' favorites:
    *   *Dracula*
    *   *One Dark*
    *   *Nord*
    *   *Cyberpunk*
    *   *Retro Green*
*   **📏 Automatic Grid Fitting**: Terminal rows and columns automatically resize to fill the container using `xterm-addon-fit`, adjusting the backend shell dimensions dynamically.
*   **📈 Session Uptime Tracker**: Real-time session uptime calculator in the footer.

---

## 🛠️ Tech Stack & Libraries

*   **Backend**: Node.js, Express.js
*   **Real-time Streams**: Socket.io
*   **Terminal Simulation**: `node-pty` (native bindings to spawn Unix pseudoterminals)
*   **Web Renderer**: `xterm.js` & `xterm-addon-fit`
*   **Styling**: Tailwind CSS & Google Fonts (JetBrains Mono / Plus Jakarta Sans)

---

## 📐 Architecture Flow

```mermaid
sequenceDiagram
    participant User as Web Browser (Xterm.js)
    participant Server as Express & Socket.io Server
    participant PTY as node-pty (Shell Process)

    User->>Server: Connect Socket.io
    User->>Server: Emit "auth" with Host Access Key
    alt Incorrect Key
        Server->>User: Emit "auth_failure"
        Server->>User: Disconnect
    else Correct Key
        Server->>User: Emit "auth_success"
        Server->>PTY: Spawn default system shell (zsh/bash)
        Server->>User: Open terminal pipeline
    end

    loop Shell Interaction
        User->>Server: Emit "input" (keystrokes)
        Server->>PTY: Write payload to stdin
        PTY->>Server: Read stdout/stderr stream
        Server->>User: Emit "output" (render text)
    end

    User->>Server: Emit "resize" (cols, rows)
    Server->>PTY: Adjust terminal columns & rows
```

---

## 🚀 Installation & Setup

### Prerequisites

*   **macOS / Linux**: Ensure you have Node.js and build compilers installed.
*   **Ubuntu / Debian Dependencies**:
    ```bash
    sudo apt-get update
    sudo apt-get install -y build-essential python3
    ```

### Step-by-Step Guide

1.  **Clone the folder and navigate to the directory**:
    ```bash
    cd web-terminal
    ```
2.  **Install dependencies**:
    ```bash
    npm install
    ```
    *Note: `node-pty` compiles native C++ bindings for your host machine's architecture during installation.*
3.  **Configure environment variables**:
    Create a `.env` file in the root directory:
    ```ini
    PORT=3000
    HOST=127.0.0.1
    TERMINAL_PASSWORD=secret-admin-pass
    ```
4.  **Launch the application**:
    ```bash
    # Production start
    npm start

    # Development auto-reloads (requires nodemon)
    npm run dev
    ```

5.  **Access the Shell**:
    *   Open your browser and navigate to: `http://127.0.0.1:3000`
    *   Enter the key (configured as `TERMINAL_PASSWORD` in `.env`).

---

## 📂 Codebase File Layout

*   [package.json](package.json) — Defines metadata and dependencies.
*   [server.js](server.js) — The main Express server bridging Socket.io and `node-pty` processes.
*   [public/index.html](public/index.html) — The HTML5 layout structure, style overrides, and CDNs.
*   [public/client.js](public/client.js) — The main terminal client logic handling connections, resize loops, keyboard hooks, and themes.

---

## 🛡️ Security Best Practices

1.  **Strict Binding**: By default, `HOST` is bound to `127.0.0.1`. This means external computers cannot hit your port. Changing this to `0.0.0.0` will expose the portal. Do this only inside secure private subnets.
2.  **Key Length**: Change the default `secret-admin-pass` in `.env` to a long, randomized string before deploying to production.
3.  **Process Isolation**: When a user logs out or the socket disconnects, the server immediately triggers `.kill()` on the shell's PID, terminating all subprocesses spawned during the session.

---
<p align="center">Created by Subrata ❤️</p>
