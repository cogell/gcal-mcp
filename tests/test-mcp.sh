#!/bin/bash

# Test script for Google Calendar MCP Server
# This script simulates how the MCP server would be invoked

echo "Testing Google Calendar MCP Server..."
echo "======================================"
echo ""
echo "Note: This will require OAuth authentication on first run."
echo "You'll need to:"
echo "1. Have Google Calendar API enabled in your Google Cloud Project"
echo "2. Create OAuth 2.0 credentials (Desktop application type)"
echo "3. Follow the authentication prompts"
echo ""
echo "Starting server..."
echo ""

# Run the built server
node ../dist/index.js