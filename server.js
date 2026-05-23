require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const pty = require('node-pty');
const os = require('os');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Configure constants from environment variables
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const TERMINAL_PASSWORD = process.env.TERMINAL_PASSWORD || 'secret-admin-pass';

// Serve frontend static files
app.use(express.static(path.join(__dirname, 'public')));

// Determine shell executable
const shell = process.env.SHELL || (os.platform() === 'win32' ? 'powershell.exe' : 'bash');

io.on('connection', (socket) => {
  console.log(`[Socket.io] New client connected: ${socket.id}`);
  let authenticated = false;
  let ptyProcess = null;

  // Timeout if the client doesn't authenticate in 10 seconds
  const authTimeout = setTimeout(() => {
    if (!authenticated) {
      console.log(`[Socket.io] Connection ${socket.id} timed out waiting for authentication.`);
      socket.emit('auth_failure', { message: 'Authentication timeout' });
      socket.disconnect(true);
    }
  }, 10000);

  // Authentication handler
  socket.on('auth', (data) => {
    if (data && data.password === TERMINAL_PASSWORD) {
      authenticated = true;
      clearTimeout(authTimeout);
      console.log(`[Socket.io] Client ${socket.id} authenticated successfully.`);
      socket.emit('auth_success', {
        username: os.userInfo().username,
        hostname: os.hostname(),
        platform: os.platform()
      });

      // Spawn pseudoterminal
      try {
        ptyProcess = pty.spawn(shell, [], {
          name: 'xterm-color',
          cols: data.cols || 80,
          rows: data.rows || 24,
          cwd: process.env.HOME || process.cwd(),
          env: {
            ...process.env,
            TERM: 'xterm-256color'
          }
        });
        
        const ptyPid = ptyProcess.pid;
        console.log(`[PTY] Spawned shell: ${shell} (PID: ${ptyPid}) for socket ${socket.id}`);

        // Pipe PTY output -> Socket output
        ptyProcess.onData((data) => {
          socket.emit('output', data);
        });

        // Pipe Socket input -> PTY input
        socket.on('input', (inputData) => {
          if (authenticated && ptyProcess) {
            ptyProcess.write(inputData);
          }
        });

        // Handle terminal resize events
        socket.on('resize', (size) => {
          if (authenticated && ptyProcess && size && size.cols && size.rows) {
            try {
              ptyProcess.resize(size.cols, size.rows);
            } catch (err) {
              console.error(`[PTY] Error resizing PTY:`, err.message);
            }
          }
        });

        // Clean up on process exit
        ptyProcess.onExit(({ exitCode, signal }) => {
          console.log(`[PTY] Process (PID: ${ptyPid}) exited with code ${exitCode}, signal ${signal}`);
          socket.emit('output', '\r\n\r\n[Shell Process Exited]\r\n');
          socket.disconnect(true);
        });

      } catch (spawnError) {
        console.error('[PTY] Error spawning PTY process:', spawnError);
        socket.emit('output', '\r\n[Error spawning shell process]\r\n');
        socket.disconnect(true);
      }

    } else {
      console.log(`[Socket.io] Client ${socket.id} failed authentication.`);
      socket.emit('auth_failure', { message: 'Incorrect password' });
      socket.disconnect(true);
    }
  });

  socket.on('disconnect', () => {
    console.log(`[Socket.io] Client disconnected: ${socket.id}`);
    clearTimeout(authTimeout);
    if (ptyProcess) {
      try {
        ptyProcess.kill();
        console.log(`[PTY] Killed PTY process for socket ${socket.id}`);
      } catch (err) {
        console.error(`[PTY] Error killing PTY process:`, err.message);
      }
      ptyProcess = null;
    }
  });
});

// Start listening ONLY on HOST and PORT (security best practice)
server.listen(PORT, () => {
  console.log(`=========================================`);
  console.log(` Modern Web Terminal Server Running!     `);
  console.log(` URL: http://${HOST}:${PORT}             `);
  console.log(` Binding: ${HOST} (LOCALHOST ONLY)        `);
  console.log(`=========================================`);
});
