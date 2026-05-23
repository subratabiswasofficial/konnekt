// Terminal configuration themes
const THEMES = {
  dracula: {
    background: '#1e1f29',
    foreground: '#f8f8f2',
    cursor: '#f8f8f0',
    cursorAccent: '#282a36',
    selectionBackground: 'rgba(255, 255, 255, 0.15)',
    black: '#21222c',
    red: '#ff5555',
    green: '#50fa7b',
    yellow: '#f1fa8c',
    blue: '#bd93f9',
    magenta: '#ff79c6',
    cyan: '#8be9fd',
    white: '#f8f8f2',
    brightBlack: '#6272a4',
    brightRed: '#ff6e6e',
    brightGreen: '#69ff94',
    brightYellow: '#ffffa5',
    brightBlue: '#d6acff',
    brightMagenta: '#ff92df',
    brightCyan: '#a4ffff',
    brightWhite: '#ffffff'
  },
  oneDark: {
    background: '#1e222a',
    foreground: '#abb2bf',
    cursor: '#528bff',
    cursorAccent: '#1e222a',
    selectionBackground: 'rgba(255, 255, 255, 0.1)',
    black: '#1e2127',
    red: '#e06c75',
    green: '#98c379',
    yellow: '#d19a66',
    blue: '#61afef',
    magenta: '#c678dd',
    cyan: '#56b6c2',
    white: '#abb2bf',
    brightBlack: '#5c6370',
    brightRed: '#e06c75',
    brightGreen: '#98c379',
    brightYellow: '#d19a66',
    brightBlue: '#61afef',
    brightMagenta: '#c678dd',
    brightCyan: '#56b6c2',
    brightWhite: '#ffffff'
  },
  nord: {
    background: '#2e3440',
    foreground: '#d8dee9',
    cursor: '#88c0d0',
    cursorAccent: '#2e3440',
    selectionBackground: 'rgba(255, 255, 255, 0.1)',
    black: '#3b4252',
    red: '#bf616a',
    green: '#a3be8c',
    yellow: '#ebcb8b',
    blue: '#81a1c1',
    magenta: '#b48ead',
    cyan: '#88c0d0',
    white: '#e5e9f0',
    brightBlack: '#4c566a',
    brightRed: '#bf616a',
    brightGreen: '#a3be8c',
    brightYellow: '#ebcb8b',
    brightBlue: '#81a1c1',
    brightMagenta: '#b48ead',
    brightCyan: '#8fbcbb',
    brightWhite: '#eceff4'
  },
  cyberpunk: {
    background: '#070913',
    foreground: '#00ffc8',
    cursor: '#ff0055',
    cursorAccent: '#070913',
    selectionBackground: 'rgba(255, 0, 85, 0.25)',
    black: '#000000',
    red: '#ff0055',
    green: '#00ffc8',
    yellow: '#ffe600',
    blue: '#00aaff',
    magenta: '#ff00ea',
    cyan: '#00ffff',
    white: '#ffffff',
    brightBlack: '#555555',
    brightRed: '#ff0055',
    brightGreen: '#00ffc8',
    brightYellow: '#ffe600',
    brightBlue: '#00aaff',
    brightMagenta: '#ff00ea',
    brightCyan: '#00ffff',
    brightWhite: '#ffffff'
  },
  retro: {
    background: '#000000',
    foreground: '#33ff33',
    cursor: '#33ff33',
    cursorAccent: '#000000',
    selectionBackground: 'rgba(51, 255, 51, 0.25)',
    black: '#000000',
    red: '#ff3333',
    green: '#33ff33',
    yellow: '#ffff33',
    blue: '#3333ff',
    magenta: '#ff33ff',
    cyan: '#33ffff',
    white: '#ffffff',
    brightBlack: '#555555',
    brightRed: '#ff3333',
    brightGreen: '#33ff33',
    brightYellow: '#ffff33',
    brightBlue: '#3333ff',
    brightMagenta: '#ff33ff',
    brightCyan: '#33ffff',
    brightWhite: '#ffffff'
  }
};

// UI Elements
const authContainer = document.getElementById('auth-container');
const appContainer = document.getElementById('app-container');

// Capture the login screen HTML structure for recreation on logout
const loginHtml = authContainer.innerHTML;

// References to login inputs/buttons that are dynamic
let authForm, passwordInput, authError, errorMessage, authSubmitBtn;

function initLoginForm() {
  authForm = document.getElementById('auth-form');
  passwordInput = document.getElementById('auth-sec-key');
  authError = document.getElementById('auth-error');
  errorMessage = document.getElementById('error-message');
  authSubmitBtn = document.getElementById('auth-submit-btn');

  authForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    // Disable button & show spinner state
    authSubmitBtn.disabled = true;
    authSubmitBtn.innerHTML = `
      <svg class="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
      <span>Authenticating...</span>
    `;
    authError.classList.add('hidden');
    
    const password = passwordInput.value;
    connectSocket(password);
  });
}

// Call initially
initLoginForm();

const headerUser = document.getElementById('header-user');
const headerHost = document.getElementById('header-host');
const infoPlatform = document.getElementById('info-platform');
const infoStatus = document.getElementById('info-status');
const logoutBtn = document.getElementById('logout-btn');
const themeSelector = document.getElementById('theme-selector');
const sessionTime = document.getElementById('session-time');

// App variables
let socket = null;
let term = null;
let fitAddon = null;
let currentFontSize = 14;
let uptimeInterval = null;
let sessionStartTime = null;

// Debouncer utility for resize events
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

// Establish socket connection and authenticate
function connectSocket(password) {
  // Connect to the same host/port the application is served on
  socket = io({
    reconnection: false // Manual reconnection or logout handling
  });

  socket.on('connect', () => {
    // Determine target shell row/column space based on layout pre-rendering
    const tempRows = 24;
    const tempCols = 80;

    // Send auth event with layout sizes
    socket.emit('auth', {
      password: password,
      cols: tempCols,
      rows: tempRows
    });
  });

  socket.on('auth_success', (sysInfo) => {
    // Restore button UI
    resetSubmitBtn();
    
    // Animate out authentication overlay
    authContainer.classList.add('opacity-0', 'pointer-events-none', 'scale-95');
    setTimeout(() => {
      authContainer.classList.add('hidden');
      
      // Clear login HTML elements to prevent iOS Keychain/Autofill overlay on terminal
      authContainer.innerHTML = '';
      
      // Animate in app container
      appContainer.classList.remove('hidden');
      // Trigger browser paint then apply layout transitions
      requestAnimationFrame(() => {
        appContainer.classList.remove('opacity-0', 'pointer-events-none', 'scale-95');
        appContainer.classList.add('opacity-100', 'scale-100');
        
        // Start terminal with metadata
        initTerminal(sysInfo);
      });
    }, 400);
  });

  socket.on('auth_failure', (err) => {
    resetSubmitBtn();
    errorMessage.textContent = err.message || 'Incorrect password.';
    authError.classList.remove('hidden');
    socket.disconnect();
  });

  socket.on('disconnect', () => {
    handleSessionDisconnect();
  });

  socket.on('connect_error', () => {
    resetSubmitBtn();
    errorMessage.textContent = 'Unable to reach backend server.';
    authError.classList.remove('hidden');
  });
}

function resetSubmitBtn() {
  authSubmitBtn.disabled = false;
  authSubmitBtn.innerHTML = `
    <span>Connect Terminal</span>
    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7l5 5m0 0l-5 5m5-5H6" />
    </svg>
  `;
}

// Initialize Xterm Terminal
function initTerminal(sysInfo) {
  // Pop system fields
  headerUser.textContent = sysInfo.username;
  headerHost.textContent = sysInfo.hostname;
  infoPlatform.textContent = sysInfo.platform;
  
  infoStatus.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block mr-1"></span>Connected`;
  infoStatus.className = 'text-emerald-400 font-semibold flex items-center space-x-1';

  // Instantiate terminal instance
  term = new Terminal({
    cursorBlink: true,
    fontSize: currentFontSize,
    fontFamily: '"JetBrains Mono", "Fira Code", monospace',
    lineHeight: 1.25,
    theme: THEMES[themeSelector.value],
    allowProposedApi: true
  });

  fitAddon = new FitAddon.FitAddon();
  term.loadAddon(fitAddon);

  // Mount terminal container
  const terminalMountNode = document.getElementById('terminal');
  terminalMountNode.innerHTML = ''; // clear initial contents
  term.open(terminalMountNode);

  // Enforce mobile-friendly input attributes on xterm's helper textarea
  const enforceAttributes = (el) => {
    // one-time-code is the standard hack to suppress iOS password autofill suggestions
    if (el.getAttribute('autocomplete') !== 'one-time-code') {
      el.setAttribute('autocomplete', 'one-time-code');
    }
    if (el.getAttribute('autocorrect') !== 'off') {
      el.setAttribute('autocorrect', 'off');
    }
    if (el.getAttribute('autocapitalize') !== 'none') {
      el.setAttribute('autocapitalize', 'none');
    }
    if (el.getAttribute('spellcheck') !== 'false') {
      el.setAttribute('spellcheck', 'false');
    }
    // Set non-semantic search name/id to prevent Keychain autofill scanners
    if (el.getAttribute('name') !== 'search-query') {
      el.setAttribute('name', 'search-query');
    }
    if (el.getAttribute('id') !== 'search-query') {
      el.setAttribute('id', 'search-query');
    }
  };

  const setupTextareaObserver = () => {
    const helper = terminalMountNode.querySelector('.xterm-helper-textarea');
    if (helper) {
      enforceAttributes(helper);
    }
  };

  // Run initially
  setupTextareaObserver();

  // Watch for subtree DOM changes (e.g. if xterm recreates/modifies the textarea)
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.type === 'childList') {
        setupTextareaObserver();
      } else if (mutation.type === 'attributes' && mutation.target.classList.contains('xterm-helper-textarea')) {
        enforceAttributes(mutation.target);
      }
    });
  });

  observer.observe(terminalMountNode, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['autocomplete', 'autocorrect', 'autocapitalize', 'spellcheck']
  });
  term._customObserver = observer;
  
  // Fit dimensions
  fitAddon.fit();
  
  // Click focus trigger for mobile keyboards
  const focusTerminal = () => {
    if (term) term.focus();
  };
  terminalMountNode.addEventListener('click', focusTerminal);
  term._customFocusHandler = focusTerminal;

  // Notify backend of true rendered row/col sizing
  socket.emit('resize', {
    cols: term.cols,
    rows: term.rows
  });

  // Handle local keystrokes -> socket PTY
  term.onData((data) => {
    if (socket && socket.connected) {
      socket.emit('input', data);
    }
  });

  // Handle socket output -> terminal renderer
  socket.on('output', (data) => {
    term.write(data);
  });

  // Trigger resized dimension handler
  const resizeHandler = debounce(() => {
    if (term && fitAddon && socket && socket.connected) {
      try {
        // Check if the helper textarea is focused before fit() runs
        const helperTextarea = terminalMountNode.querySelector('.xterm-helper-textarea');
        const isFocused = document.activeElement === helperTextarea;
        
        fitAddon.fit();
        
        // Refocus the terminal if it was focused to prevent mobile keyboard from closing
        if (isFocused) {
          term.focus();
        }
        
        socket.emit('resize', {
          cols: term.cols,
          rows: term.rows
        });
      } catch (e) {
        console.error('Fit adjustment error:', e);
      }
    }
  }, 150);

  const handleVisualResize = () => {
    if (window.visualViewport) {
      const height = window.visualViewport.height;
      document.documentElement.style.height = `${height}px`;
      document.body.style.height = `${height}px`;
    }
    resizeHandler();
  };

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', handleVisualResize);
    const height = window.visualViewport.height;
    document.documentElement.style.height = `${height}px`;
    document.body.style.height = `${height}px`;
  }
  window.addEventListener('resize', handleVisualResize);

  // Store resize handler callback reference to dispose it on logout
  term._customResizeHandler = handleVisualResize;

  // Track session uptime
  sessionStartTime = new Date();
  uptimeInterval = setInterval(updateUptime, 1000);
}

// Uptime duration formatter
function updateUptime() {
  if (!sessionStartTime) return;
  const elapsedMs = new Date() - sessionStartTime;
  const totalSecs = Math.floor(elapsedMs / 1000);
  const hrs = String(Math.floor(totalSecs / 3600)).padStart(2, '0');
  const mins = String(Math.floor((totalSecs % 3600) / 60)).padStart(2, '0');
  const secs = String(totalSecs % 60).padStart(2, '0');
  sessionTime.textContent = `Uptime: ${hrs}:${mins}:${secs}`;
}

// Handle font adjustments
window.adjustFontSize = function (diff) {
  if (!term || !fitAddon) return;
  
  const targetSize = currentFontSize + diff;
  if (targetSize >= 10 && targetSize <= 24) {
    currentFontSize = targetSize;
    term.options.fontSize = currentFontSize;
    
    // Fit and update rows/cols
    fitAddon.fit();
    if (socket && socket.connected) {
      socket.emit('resize', {
        cols: term.cols,
        rows: term.rows
      });
    }
  }
};

// Handle Theme changes
themeSelector.addEventListener('change', () => {
  const themeKey = themeSelector.value;
  if (term && THEMES[themeKey]) {
    term.options.theme = THEMES[themeKey];
  }
});

// Handle logout click
logoutBtn.addEventListener('click', () => {
  if (socket) {
    socket.disconnect();
  }
});

// Reset terminal screen on disconnect
function handleSessionDisconnect() {
  // Clear uptime timers
  if (uptimeInterval) {
    clearInterval(uptimeInterval);
    uptimeInterval = null;
  }
  
  // Update header status badge
  infoStatus.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-rose-500 inline-block mr-1"></span>Disconnected`;
  infoStatus.className = 'text-rose-500 font-semibold flex items-center space-x-1';

  if (term) {
    term.write('\r\n\r\n\x1b[31;1m[Session Disconnected]\x1b[0m\r\n');
    // Remove custom resize handler listener
    if (term._customResizeHandler) {
      window.removeEventListener('resize', term._customResizeHandler);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', term._customResizeHandler);
      }
    }
    // Remove custom focus listeners
    if (term._customFocusHandler) {
      const terminalMountNode = document.getElementById('terminal');
      if (terminalMountNode) {
        terminalMountNode.removeEventListener('click', term._customFocusHandler);
      }
    }
    // Disconnect custom MutationObserver
    if (term._customObserver) {
      term._customObserver.disconnect();
    }
    // Reset heights
    document.documentElement.style.height = '';
    document.body.style.height = '';
  }

  // Gracefully transition back to password gate
  setTimeout(() => {
    // Fade out main UI
    appContainer.classList.add('opacity-0', 'pointer-events-none', 'scale-95');
    
    setTimeout(() => {
      appContainer.classList.add('hidden');
      
      // Clean terminal element
      const terminalMountNode = document.getElementById('terminal');
      if (terminalMountNode) terminalMountNode.innerHTML = '';
      term = null;
      fitAddon = null;
      
      // Restore password screen & form nodes
      authContainer.innerHTML = loginHtml;
      initLoginForm();
      
      authContainer.classList.remove('hidden');
      requestAnimationFrame(() => {
        authContainer.classList.remove('opacity-0', 'pointer-events-none', 'scale-95');
        authContainer.classList.add('opacity-100', 'scale-100');
      });
    }, 500);
  }, 1500);
}

// Prevent default scroll bouncing on mobile, except within the scrollable terminal area
document.body.addEventListener('touchmove', (e) => {
  const isTerminalScrollable = e.target.closest('.xterm-viewport');
  if (!isTerminalScrollable) {
    e.preventDefault();
  }
}, { passive: false });

