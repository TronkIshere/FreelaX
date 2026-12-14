import { createContext, useContext } from 'react';
import type { User } from '@/api/types';

export type Session =
  | { status: 'checking' }
  | { status: 'guest'; reason?: string }
  | { status: 'error'; message: string }
  | { status: 'ready'; user: User };

export interface SessionContextValue {
  session: Session;
  retryRestore: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  reconcileUser: () => Promise<void>;
}

export const SessionContext = createContext<SessionContextValue | null>(null);

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('SessionProvider is missing.');
  return value;
}
