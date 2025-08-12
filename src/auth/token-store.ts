import * as fs from 'fs/promises';
import * as path from 'path';
import { homedir } from 'os';
import { Auth } from 'googleapis';
type Credentials = Auth.Credentials;

const TOKEN_DIR = path.join(homedir(), '.mcp-gcal');
const TOKEN_PATH = path.join(TOKEN_DIR, 'tokens.json');
const CREDENTIALS_PATH = path.join(TOKEN_DIR, 'credentials.json');

export class TokenStore {
  async ensureTokenDir(): Promise<void> {
    try {
      await fs.mkdir(TOKEN_DIR, { recursive: true, mode: 0o700 });
    } catch (error) {
      console.error('Error creating token directory:', error);
    }
  }

  async saveTokens(tokens: Credentials): Promise<void> {
    await this.ensureTokenDir();
    await fs.writeFile(TOKEN_PATH, JSON.stringify(tokens, null, 2), {
      mode: 0o600
    });
  }

  async loadTokens(): Promise<Credentials | null> {
    try {
      const data = await fs.readFile(TOKEN_PATH, 'utf-8');
      return JSON.parse(data);
    } catch (error) {
      return null;
    }
  }

  async saveCredentials(credentials: any): Promise<void> {
    await this.ensureTokenDir();
    await fs.writeFile(CREDENTIALS_PATH, JSON.stringify(credentials, null, 2), {
      mode: 0o600
    });
  }

  async loadCredentials(): Promise<any | null> {
    try {
      const data = await fs.readFile(CREDENTIALS_PATH, 'utf-8');
      return JSON.parse(data);
    } catch (error) {
      return null;
    }
  }

  async clearTokens(): Promise<void> {
    try {
      await fs.unlink(TOKEN_PATH);
    } catch (error) {
      // Ignore if file doesn't exist
    }
  }
}