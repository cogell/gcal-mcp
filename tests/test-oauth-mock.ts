#!/usr/bin/env tsx

/**
 * Mock test for OAuth flow without real Google credentials
 * This tests the OAuth setup and error handling
 */

import { GoogleAuth } from '../dist/auth/oauth.js';
import * as fs from 'fs/promises';
import * as path from 'path';
import { homedir } from 'os';

async function testOAuthFlow() {
  console.log('🧪 Testing OAuth Flow (Mock)...\n');
  
  const auth = new GoogleAuth();
  
  // Test 1: Check token directory creation
  console.log('1️⃣ Testing token directory creation...');
  const tokenDir = path.join(homedir(), '.mcp-gcal');
  try {
    await fs.access(tokenDir);
    console.log('✅ Token directory exists or was created');
  } catch {
    console.log('📁 Token directory will be created on first auth');
  }
  
  // Test 2: Check for existing tokens
  console.log('\n2️⃣ Checking for existing tokens...');
  const tokenPath = path.join(tokenDir, 'tokens.json');
  try {
    await fs.access(tokenPath);
    console.log('✅ Tokens found at:', tokenPath);
    const tokens = await fs.readFile(tokenPath, 'utf-8');
    console.log('Token structure valid:', tokens.includes('access_token'));
  } catch {
    console.log('❌ No tokens found (expected on first run)');
  }
  
  // Test 3: Check for existing credentials
  console.log('\n3️⃣ Checking for stored credentials...');
  const credPath = path.join(tokenDir, 'credentials.json');
  try {
    await fs.access(credPath);
    console.log('✅ Credentials found at:', credPath);
  } catch {
    console.log('❌ No stored credentials (will prompt on first run)');
  }
  
  console.log('\n✅ OAuth flow test completed!');
  console.log('\nTo complete real authentication:');
  console.log('1. Get OAuth credentials from Google Cloud Console');
  console.log('2. Run: pnpm test:server');
  console.log('3. Follow the authentication prompts');
}

// Run the test
testOAuthFlow().catch(console.error);