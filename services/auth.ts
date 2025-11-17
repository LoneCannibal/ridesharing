import { account, databases, DATABASE_ID, COLLECTIONS, ID } from './appwrite';
import { Models } from 'appwrite';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

// Complete browser session on redirect for mobile
WebBrowser.maybeCompleteAuthSession();

export interface User {
  $id: string;
  name: string;
  email: string;
  prefs?: Models.Preferences;
}

export const authService = {
  // Get current logged in user
  async getCurrentUser(): Promise<User | null> {
    try {
      const user = await account.get();
      return user as User;
    } catch (error) {
      console.log('No active session:', error);
      return null;
    }
  },

  // Create OAuth2 session with Google
  async loginWithGoogle(): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        // For web, use direct OAuth
        account.createOAuth2Session(
          'google',
          'http://localhost:8081/(tabs)/find-trip',
          'http://localhost:8081/login'
        );
      } else {
        // For mobile - Use WebBrowser to open OAuth URL
        const redirectUrl = 'appwrite-callback-691a4737001ed39932e6://auth-callback';
        const oauthUrl = `https://sgp.cloud.appwrite.io/v1/account/sessions/oauth2/google?success=${encodeURIComponent(redirectUrl)}&failure=${encodeURIComponent(redirectUrl)}&project=691a4737001ed39932e6`;

        const result = await WebBrowser.openAuthSessionAsync(
          oauthUrl,
          redirectUrl
        );

        if (result.type === 'success') {
          console.log('OAuth success');
          // Session is now created, will be picked up by getCurrentUser
        } else if (result.type === 'cancel') {
          throw new Error('Authentication was cancelled');
        } else {
          throw new Error('Authentication failed');
        }
      }
    } catch (error) {
      console.error('Error creating Google OAuth session:', error);
      throw error;
    }
  },

  // Get current session
  async getSession(): Promise<Models.Session | null> {
    try {
      const session = await account.getSession('current');
      return session;
    } catch (error) {
      console.log('No active session');
      return null;
    }
  },

  // Logout
  async logout(): Promise<void> {
    try {
      await account.deleteSession('current');
    } catch (error) {
      console.error('Error logging out:', error);
      throw error;
    }
  },

  // Create user profile in database (optional - for additional user data)
  async createUserProfile(userId: string, name: string, email: string): Promise<void> {
    try {
      await databases.createDocument(
        DATABASE_ID,
        COLLECTIONS.USERS,
        userId,
        {
          name,
          email,
          createdAt: new Date().toISOString(),
        }
      );
    } catch (error) {
      // User profile might already exist, that's okay
      console.log('User profile creation skipped:', error);
    }
  },

  // Email/Password authentication methods (optional fallback)
  async createAccount(email: string, password: string, name: string): Promise<User> {
    try {
      const response = await account.create(
        ID.unique(),
        email,
        password,
        name
      );

      // Auto-login after account creation
      await this.loginWithEmail(email, password);

      return response as User;
    } catch (error) {
      console.error('Error creating account:', error);
      throw error;
    }
  },

  async loginWithEmail(email: string, password: string): Promise<Models.Session> {
    try {
      // Check if there's already an active session
      try {
        const existingSession = await account.getSession('current');
        if (existingSession) {
          // Delete existing session first
          await account.deleteSession('current');
        }
      } catch (error) {
        // No existing session, continue with login
      }

      const session = await account.createEmailPasswordSession(email, password);
      return session;
    } catch (error) {
      console.error('Error logging in:', error);
      throw error;
    }
  },
};
