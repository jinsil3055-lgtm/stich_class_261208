export type AppRoute = '/' | '/login' | '/signup' | '/chatbot' | '/user-info';

export type AuthProviderType = 'password' | 'google.com';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  statusLabel: string;
  provider: AuthProviderType;
  emailVerified?: boolean;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}
