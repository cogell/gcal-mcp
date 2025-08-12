#!/usr/bin/env tsx

/**
 * Test client for Google Calendar MCP Server
 * This tests the MCP server by connecting as a client and calling the list-calendars tool
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

async function testMCPServer() {
  console.log('🧪 Testing Google Calendar MCP Server...\n');
  
  try {
    // Create transport to connect to the server
    const transport = new StdioClientTransport({
      command: 'node',
      args: ['/Users/cogell/projects/empire/mcp-servers/gcal/dist/index.js'],
      env: {
        ...process.env,
        GOOGLE_CLIENT_ID: 'test-client-id',
        GOOGLE_CLIENT_SECRET: 'test-secret'
      }
    });
    
    // Create and connect client
    const client = new Client(
      {
        name: 'test-client',
        version: '1.0.0'
      },
      {
        capabilities: {}
      }
    );
    
    await client.connect(transport);
    console.log('✅ Connected to MCP server\n');
    
    // List available tools
    console.log('📋 Listing available tools...');
    const tools = await client.listTools();
    console.log('Available tools:', tools.tools?.map(t => t.name));
    console.log('');
    
    // Call the list-calendars tool
    console.log('📅 Calling list-calendars tool...');
    const result = await client.callTool({
      name: 'list-calendars',
      arguments: {
        showHidden: false
      }
    });
    
    console.log('Result:', JSON.stringify(result, null, 2));
    
    // Clean up
    await transport.close();
    console.log('\n✅ Test completed successfully!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

// Run the test
testMCPServer().catch(console.error);