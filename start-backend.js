#!/usr/bin/env node

import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🚀 Starting RequireNG Backend Server...\n');

// Set environment variables
process.env.MASTER_ENCRYPTION_KEY = 'requireng-master-encryption-key-2024-development-only-make-it-long-and-random';
process.env.JWT_SECRET = 'requireng-super-secret-jwt-key-2024-development-only-make-it-long-and-random';
process.env.ENCRYPTION_SECRET = 'requireng-encryption-secret-key-2024-development-only';
process.env.SMTP_HOST = 'smtp.gmail.com';
process.env.SMTP_USER = 'demo@gmail.com';
process.env.SMTP_PASSWORD = 'demo_password';
process.env.SMTP_FROM = 'demo@gmail.com';
process.env.BSC_RPC_URL = 'https://bsc-dataseed1.binance.org/';
process.env.ETHEREUM_RPC_URL = 'https://eth.llamarpc.com';
process.env.POLYGON_RPC_URL = 'https://polygon-rpc.com/';

console.log('✅ Environment variables set successfully!\n');

// Path to the backend server
const backendPath = path.join(__dirname, 'backend', 'server.js');

console.log('📁 Backend path:', backendPath);
console.log('🔄 Starting Node.js server...\n');

// Start the backend server
const server = spawn('node', [backendPath], {
  stdio: 'inherit',
  cwd: path.join(__dirname, 'backend')
});

server.on('error', (error) => {
  console.error('❌ Failed to start server:', error.message);
  process.exit(1);
});

server.on('close', (code) => {
  console.log(`\n🛑 Server exited with code ${code}`);
  process.exit(code);
});

// Handle Ctrl+C
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down server...');
  server.kill('SIGINT');
});