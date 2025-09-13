const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting Require.ng Backend Server...\n');

// Change to backend directory and start the server
const backendPath = path.join(__dirname, 'backend');
const serverProcess = spawn('npm', ['start'], {
  cwd: backendPath,
  stdio: 'inherit',
  shell: true
});

serverProcess.on('close', (code) => {
  console.log(`\n📊 Server process exited with code ${code}`);
});

serverProcess.on('error', (err) => {
  console.error('❌ Failed to start server:', err);
});

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down server...');
  serverProcess.kill('SIGINT');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Shutting down server...');
  serverProcess.kill('SIGTERM');
  process.exit(0);
});

