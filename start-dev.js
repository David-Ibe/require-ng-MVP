#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');
const os = require('os');

console.log('🚀 Starting Require.ng Development Environment...\n');

// Kill any existing processes on our ports
async function killExistingProcesses() {
  const isWindows = os.platform() === 'win32';
  
  try {
    console.log('🔄 Cleaning up existing processes...');
    
    if (isWindows) {
      // Kill processes using our ports on Windows
      spawn('taskkill', ['/F', '/IM', 'node.exe'], { stdio: 'ignore' });
      await new Promise(resolve => setTimeout(resolve, 2000));
    } else {
      // Kill processes using our ports on Unix/Linux/Mac
      spawn('pkill', ['-f', 'node'], { stdio: 'ignore' });
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
    
    console.log('✅ Cleanup complete\n');
  } catch (error) {
    console.log('⚠️ Cleanup warning (this is usually fine):', error.message);
  }
}

// Start backend server
function startBackend() {
  console.log('🔧 Starting Backend Server...');
  
  const backend = spawn('node', ['simple-backend.cjs'], {
    cwd: process.cwd(),
    stdio: ['inherit', 'pipe', 'pipe']
  });

  backend.stdout.on('data', (data) => {
    console.log(`[BACKEND] ${data.toString().trim()}`);
  });

  backend.stderr.on('data', (data) => {
    console.error(`[BACKEND ERROR] ${data.toString().trim()}`);
  });

  backend.on('close', (code) => {
    console.log(`[BACKEND] Process exited with code ${code}`);
    if (code !== 0) {
      console.log('🔄 Restarting backend server...');
      setTimeout(startBackend, 3000); // Restart after 3 seconds
    }
  });

  return backend;
}

// Start frontend server
function startFrontend() {
  console.log('🎨 Starting Frontend Server...');
  
  const frontend = spawn('npm', ['run', 'dev'], {
    cwd: process.cwd(),
    stdio: ['inherit', 'pipe', 'pipe'],
    shell: true
  });

  frontend.stdout.on('data', (data) => {
    console.log(`[FRONTEND] ${data.toString().trim()}`);
  });

  frontend.stderr.on('data', (data) => {
    console.error(`[FRONTEND ERROR] ${data.toString().trim()}`);
  });

  frontend.on('close', (code) => {
    console.log(`[FRONTEND] Process exited with code ${code}`);
    if (code !== 0) {
      console.log('🔄 Restarting frontend server...');
      setTimeout(startFrontend, 3000); // Restart after 3 seconds
    }
  });

  return frontend;
}

// Main startup function
async function startDevelopment() {
  await killExistingProcesses();
  
  console.log('🔥 Starting servers...\n');
  
  // Start backend first
  const backendProcess = startBackend();
  
  // Wait a bit for backend to start
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  // Start frontend
  const frontendProcess = startFrontend();
  
  // Handle graceful shutdown
  process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down development servers...');
    backendProcess.kill();
    frontendProcess.kill();
    process.exit(0);
  });

  process.on('SIGTERM', () => {
    console.log('\n🛑 Shutting down development servers...');
    backendProcess.kill();
    frontendProcess.kill();
    process.exit(0);
  });

  console.log('\n✅ Development environment started!');
  console.log('📍 Frontend: http://localhost:8080');
  console.log('📍 Backend:  http://localhost:5000');
  console.log('\n💡 Press Ctrl+C to stop all servers\n');
}

// Start the development environment
startDevelopment().catch(console.error);
