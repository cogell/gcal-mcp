#!/usr/bin/env tsx

/**
 * Test MCP protocol communication
 * This creates a mock MCP client to test the server's protocol handling
 */

import { spawn } from 'child_process';
import * as readline from 'readline';

async function testMCPProtocol() {
  console.log('🧪 Testing MCP Protocol Communication...\n');
  
  // Start the server as a subprocess
  const serverProcess = spawn('node', ['dist/index.js'], {
    stdio: ['pipe', 'pipe', 'inherit'],
    env: {
      ...process.env,
      // Provide a mock credentials path to bypass the prompt
      GOOGLE_CREDENTIALS_PATH: 'examples/credentials-template.json'
    }
  });
  
  // Set up readline interface for server output
  const rl = readline.createInterface({
    input: serverProcess.stdout,
    crlfDelay: Infinity
  });
  
  let outputBuffer = '';
  
  rl.on('line', (line) => {
    console.log('Server output:', line);
    outputBuffer += line + '\n';
  });
  
  // Test 1: Send initialize request
  console.log('1️⃣ Sending initialize request...');
  const initRequest = {
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: {
        name: 'test-client',
        version: '1.0.0'
      }
    }
  };
  
  serverProcess.stdin.write(JSON.stringify(initRequest) + '\n');
  
  // Wait a bit for response
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Test 2: Send initialized notification
  console.log('2️⃣ Sending initialized notification...');
  const initializedNotif = {
    jsonrpc: '2.0',
    method: 'notifications/initialized'
  };
  
  serverProcess.stdin.write(JSON.stringify(initializedNotif) + '\n');
  
  await new Promise(resolve => setTimeout(resolve, 500));
  
  // Test 3: Request tool list
  console.log('3️⃣ Requesting tool list...');
  const toolsRequest = {
    jsonrpc: '2.0',
    id: 2,
    method: 'tools/list'
  };
  
  serverProcess.stdin.write(JSON.stringify(toolsRequest) + '\n');
  
  await new Promise(resolve => setTimeout(resolve, 500));
  
  // Clean up
  console.log('\n4️⃣ Shutting down server...');
  serverProcess.kill('SIGTERM');
  
  await new Promise(resolve => setTimeout(resolve, 500));
  
  console.log('\n✅ MCP Protocol test completed!');
  
  // Check if we got expected responses
  if (outputBuffer.includes('Authentication') || outputBuffer.includes('OAuth')) {
    console.log('⚠️  Server requires authentication - this is expected');
    console.log('   To test with real auth, set up Google OAuth credentials');
  }
}

// Run the test
testMCPProtocol().catch(console.error);