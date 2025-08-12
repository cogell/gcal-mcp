#!/bin/bash

# Validation script for Google Calendar MCP Server setup
# This checks that everything is properly configured

echo "🔍 Validating Google Calendar MCP Server Setup"
echo "=============================================="
echo ""

# Check Node.js version
echo "1️⃣ Checking Node.js version..."
NODE_VERSION=$(node -v)
echo "   Node.js version: $NODE_VERSION"
if [[ "$NODE_VERSION" < "v18" ]]; then
    echo "   ❌ Node.js 18+ required"
    exit 1
else
    echo "   ✅ Node.js version OK"
fi
echo ""

# Check if built
echo "2️⃣ Checking build artifacts..."
if [ -f "dist/index.js" ]; then
    echo "   ✅ Built files found"
else
    echo "   ❌ No built files found. Run: pnpm build"
    exit 1
fi
echo ""

# Check dependencies
echo "3️⃣ Checking dependencies..."
if [ -d "node_modules" ]; then
    echo "   ✅ Dependencies installed"
else
    echo "   ❌ Dependencies not installed. Run: pnpm install"
    exit 1
fi
echo ""

# Check for token directory
echo "4️⃣ Checking token directory..."
TOKEN_DIR="$HOME/.mcp-gcal"
if [ -d "$TOKEN_DIR" ]; then
    echo "   ✅ Token directory exists: $TOKEN_DIR"
    if [ -f "$TOKEN_DIR/tokens.json" ]; then
        echo "   ✅ Tokens found (already authenticated)"
    else
        echo "   ⚠️  No tokens found (will need to authenticate)"
    fi
else
    echo "   ℹ️  Token directory will be created on first run"
fi
echo ""

# Check executable permissions
echo "5️⃣ Checking file permissions..."
if [ -x "dist/index.js" ]; then
    echo "   ✅ index.js is executable"
else
    echo "   ⚠️  Making index.js executable..."
    chmod +x dist/index.js
    echo "   ✅ Fixed permissions"
fi
echo ""

# Test import
echo "6️⃣ Testing ES module imports..."
node -e "import('./dist/index.js').then(() => console.log('   ✅ ES modules working')).catch(e => console.log('   ❌ ES module error:', e.message))" 2>/dev/null &
sleep 1
kill $! 2>/dev/null
echo ""

echo "✅ Setup validation complete!"
echo ""
echo "Next steps:"
echo "1. Get OAuth credentials from Google Cloud Console"
echo "2. Run: pnpm test:server"
echo "3. Follow authentication prompts"
echo "4. Configure Claude Desktop with:"
echo "   {\"mcpServers\": {\"google-calendar\": {\"command\": \"npx\", \"args\": [\"@cogell/gcal-mcp\"]}}}"