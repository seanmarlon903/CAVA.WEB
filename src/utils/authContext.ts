import { createContext, useContext } from 'react'
import type { Session } from '@supabase/supabase-js'

export interface AuthState {
  session: Session | null
  loading: boolean
  signingIn: boolean
  googleEnabled: boolean | null
  error: string
  signIn: (fragranceId?: string) => Promise<void>
  signOut: () => Promise<void>
}
export const AuthContext = createContext<AuthState>({ session: null, loading: true, signingIn: false, googleEnabled: null, error: '', signIn: async () => {}, signOut: async () => {} })
export const useAuth = () => useContext(AuthContext)
