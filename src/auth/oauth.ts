import { google, Auth } from 'googleapis';
type OAuth2Client = Auth.OAuth2Client;
import * as http from 'http';
import * as url from 'url';
import { TokenStore } from './token-store.js';
import * as readline from 'readline';
import * as fs from 'fs/promises';

const SCOPES = [
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/calendar.events'
];

export class GoogleAuth {
  private oauth2Client: OAuth2Client | null = null;
  private tokenStore: TokenStore;

  constructor() {
    this.tokenStore = new TokenStore();
  }

  async initialize(): Promise<OAuth2Client> {
    // Try to load existing tokens first
    const tokens = await this.tokenStore.loadTokens();
    
    if (tokens) {
      // We have tokens, create OAuth client with them
      const credentials = await this.getCredentials();
      this.oauth2Client = new google.auth.OAuth2(
        credentials.installed?.client_id || credentials.web?.client_id,
        credentials.installed?.client_secret || credentials.web?.client_secret,
        credentials.installed?.redirect_uris?.[0] || credentials.web?.redirect_uris?.[0] || 'http://localhost:3000/oauth2callback'
      );
      
      this.oauth2Client.setCredentials(tokens);
      
      // Set up token refresh handler
      this.oauth2Client.on('tokens', async (tokens) => {
        if (tokens.refresh_token) {
          await this.tokenStore.saveTokens(tokens);
        }
      });
      
      // Check if token is expired and refresh if needed
      if (tokens.expiry_date && tokens.expiry_date <= Date.now()) {
        try {
          const { credentials } = await this.oauth2Client.refreshAccessToken();
          await this.tokenStore.saveTokens(credentials);
        } catch (error) {
          console.error('Error refreshing token, need to re-authenticate:', error);
          await this.tokenStore.clearTokens();
          return this.authenticate();
        }
      }
      
      return this.oauth2Client;
    } else {
      // No tokens, need to authenticate
      return this.authenticate();
    }
  }

  private async getCredentials(): Promise<any> {
    // Check if credentials are already stored
    let credentials = await this.tokenStore.loadCredentials();
    
    if (!credentials) {
      // First, check for individual environment variables
      const clientId = process.env.GOOGLE_CLIENT_ID;
      const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
      const redirectUri = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3000/oauth2callback';
      
      if (clientId && clientSecret) {
        // Build credentials object from environment variables
        credentials = {
          installed: {
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uris: [redirectUri],
            project_id: process.env.GOOGLE_PROJECT_ID,
            auth_uri: 'https://accounts.google.com/o/oauth2/auth',
            token_uri: 'https://oauth2.googleapis.com/token',
            auth_provider_x509_cert_url: 'https://www.googleapis.com/oauth2/v1/certs'
          }
        };
        await this.tokenStore.saveCredentials(credentials);
      } else {
        // Check for credentials file path
        const credPath = process.env.GOOGLE_CREDENTIALS_PATH;
        
        if (credPath) {
          try {
            const credData = await fs.readFile(credPath, 'utf-8');
            credentials = JSON.parse(credData);
            await this.tokenStore.saveCredentials(credentials);
          } catch (error) {
            console.error('Error reading credentials from file:', error);
          }
        }
      }
      
      if (!credentials) {
        // Prompt user for credentials
        console.log('\n🔐 Google OAuth Setup Required');
        console.log('================================');
        console.log('You can provide credentials in one of these ways:');
        console.log('');
        console.log('Option 1: Set environment variables:');
        console.log('  GOOGLE_CLIENT_ID=your-client-id');
        console.log('  GOOGLE_CLIENT_SECRET=your-client-secret');
        console.log('');
        console.log('Option 2: Set path to credentials JSON:');
        console.log('  GOOGLE_CREDENTIALS_PATH=/path/to/credentials.json');
        console.log('');
        console.log('Option 3: Download from Google Cloud Console:');
        console.log('  1. Go to: https://console.cloud.google.com/apis/credentials');
        console.log('  2. Create OAuth 2.0 Client ID (Desktop application)');
        console.log('  3. Download the JSON file\n');
        
        const credPath = await this.promptUser('Enter path to credentials JSON file: ');
        
        try {
          const credData = await fs.readFile(credPath, 'utf-8');
          credentials = JSON.parse(credData);
          await this.tokenStore.saveCredentials(credentials);
        } catch (error) {
          throw new Error(`Failed to read credentials file: ${error}`);
        }
      }
    }
    
    return credentials;
  }

  private async authenticate(): Promise<OAuth2Client> {
    const credentials = await this.getCredentials();
    
    // Create OAuth client
    this.oauth2Client = new google.auth.OAuth2(
      credentials.installed?.client_id || credentials.web?.client_id,
      credentials.installed?.client_secret || credentials.web?.client_secret,
      'http://localhost:3000/oauth2callback'
    );
    
    // Generate auth URL
    const authUrl = this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: SCOPES,
      prompt: 'consent'
    });
    
    console.log('\n🔗 Please visit this URL to authenticate:');
    console.log(authUrl);
    console.log('\nWaiting for authentication...');
    
    // Start callback server
    const code = await this.waitForCallback();
    
    // Exchange code for tokens
    const { tokens } = await this.oauth2Client.getToken(code);
    this.oauth2Client.setCredentials(tokens);
    
    // Save tokens
    await this.tokenStore.saveTokens(tokens);
    
    // Set up token refresh handler
    this.oauth2Client.on('tokens', async (tokens) => {
      if (tokens.refresh_token) {
        await this.tokenStore.saveTokens(tokens);
      }
    });
    
    console.log('✅ Authentication successful! Tokens saved.');
    
    return this.oauth2Client;
  }

  private waitForCallback(): Promise<string> {
    return new Promise((resolve, reject) => {
      const server = http.createServer(async (req, res) => {
        try {
          const query = url.parse(req.url!, true).query;
          
          if (query.code) {
            res.writeHead(200, { 'Content-Type': 'text/html' });
            res.end(`
              <html>
                <body>
                  <h1>Authentication Successful!</h1>
                  <p>You can close this window and return to the terminal.</p>
                  <script>window.close();</script>
                </body>
              </html>
            `);
            
            server.close();
            resolve(query.code as string);
          } else if (query.error) {
            res.writeHead(400, { 'Content-Type': 'text/html' });
            res.end(`
              <html>
                <body>
                  <h1>Authentication Failed</h1>
                  <p>Error: ${query.error}</p>
                </body>
              </html>
            `);
            
            server.close();
            reject(new Error(`Authentication failed: ${query.error}`));
          }
        } catch (error) {
          server.close();
          reject(error);
        }
      });
      
      server.listen(3000, () => {
        console.log('Callback server listening on http://localhost:3000');
      });
      
      // Timeout after 5 minutes
      setTimeout(() => {
        server.close();
        reject(new Error('Authentication timeout'));
      }, 5 * 60 * 1000);
    });
  }

  private promptUser(question: string): Promise<string> {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
    
    return new Promise((resolve) => {
      rl.question(question, (answer) => {
        rl.close();
        resolve(answer.trim());
      });
    });
  }

  getClient(): OAuth2Client | null {
    return this.oauth2Client;
  }
}