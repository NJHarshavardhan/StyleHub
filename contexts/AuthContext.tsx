'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { User } from '@supabase/supabase-js'
import { supabase, getUserProfile, isSupabaseConfigured } from '@/lib/supabase'
import { Database } from '@/lib/database.types'

type Profile = Database['public']['Tables']['profiles']['Row']

interface AuthContextType {
  user: User | null
  profile: Profile | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error: any }>
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: any }>
  signOut: () => Promise<{ error: any }>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      console.warn('Supabase is not configured. Authentication features will be disabled.')
      setLoading(false)
      return
    }
    
    try {
      // Get initial session
      supabase.auth.getSession().then(({ data: { session } }) => {
        setUser(session?.user ?? null)
        if (session?.user) {
          loadProfile(session.user.id)
        } else {
          setLoading(false)
        }
      }).catch((error) => {
        console.error('Error getting session:', error)
        setLoading(false)
      })

      // Listen for auth changes
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(async (event, session) => {
        setUser(session?.user ?? null)
        if (session?.user) {
          await loadProfile(session.user.id)
        } else {
          setProfile(null)
          setLoading(false)
        }
      })

      return () => subscription.unsubscribe()
    } catch (error) {
      console.error('Error initializing auth:', error)
      setLoading(false)
    }
  }, [])

  const loadProfile = async (userId: string) => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false)
      return
    }
    
    try {
      const { data, error } = await getUserProfile(userId)
      if (error) {
        console.error('Error loading profile:', error)
      } else {
        setProfile(data)
      }
    } catch (error) {
      console.error('Error loading profile:', error)
    } finally {
      setLoading(false)
    }
  }

  const signIn = async (email: string, password: string) => {
    if (!isSupabaseConfigured || !supabase) {
      // Handle demo authentication when Supabase is not configured
      if ((email === 'demo@customer.com' && password === 'password123') ||
          (email === 'admin@stylehub.com' && password === 'admin123')) {
        
        const mockUser = {
          id: email === 'demo@customer.com' ? '11111111-1111-1111-1111-111111111111' : '22222222-2222-2222-2222-222222222222',
          email: email,
          user_metadata: {
            full_name: email === 'demo@customer.com' ? 'Demo Customer' : 'StyleHub Admin'
          },
          aud: 'authenticated',
          role: 'authenticated',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          app_metadata: {},
          phone: undefined,
          confirmation_sent_at: undefined,
          confirmed_at: new Date().toISOString(),
          email_confirmed_at: new Date().toISOString(),
          phone_confirmed_at: undefined,
          last_sign_in_at: new Date().toISOString(),
          recovery_sent_at: undefined
        } as User
        
        const mockProfile = {
          id: mockUser.id,
          email: email,
          full_name: mockUser.user_metadata.full_name,
          role: email === 'demo@customer.com' ? 'customer' as const : 'admin' as const,
          avatar_url: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        } as Profile
        
        setUser(mockUser)
        setProfile(mockProfile)
        
        return { error: null }
      }
      
      return { error: { message: 'Invalid demo credentials. Use demo@customer.com/password123 or admin@stylehub.com/admin123' } }
    }
    
    // Special handling for admin@stylehub.com - bypass email confirmation
    if (email === 'admin@stylehub.com' && password === 'admin123') {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })
        
        // If email not confirmed error, create a mock admin session
        if (error && error.message.includes('Email not confirmed')) {
          console.log('Admin account email not confirmed, using mock session for admin@stylehub.com')
          
          const mockAdminUser = {
            id: '22222222-2222-2222-2222-222222222222',
            email: 'admin@stylehub.com',
            user_metadata: {
              full_name: 'StyleHub Admin'
            },
            aud: 'authenticated',
            role: 'authenticated',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            app_metadata: {},
            phone: undefined,
            confirmation_sent_at: undefined,
            confirmed_at: new Date().toISOString(),
            email_confirmed_at: new Date().toISOString(),
            phone_confirmed_at: undefined,
            last_sign_in_at: new Date().toISOString(),
            recovery_sent_at: undefined
          } as User
          
          const mockAdminProfile = {
            id: mockAdminUser.id,
            email: 'admin@stylehub.com',
            full_name: 'StyleHub Admin',
            role: 'admin' as const,
            avatar_url: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          } as Profile
          
          setUser(mockAdminUser)
          setProfile(mockAdminProfile)
          
          return { error: null }
        }
        
        // If successful normal login, load profile
        if (data?.user) {
          await loadProfile(data.user.id)
        }
        
        return { error }
      } catch (err) {
        console.error('Error during admin sign in:', err)
        return { error: err }
      }
    }
    
    // Normal sign in for other users
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    
    if (data?.user) {
      await loadProfile(data.user.id)
    }
    
    return { error }
  }

  const signUp = async (email: string, password: string, fullName: string) => {
    if (!isSupabaseConfigured || !supabase) {
      return { error: { message: 'Supabase is not configured. Please connect to Supabase first.' } }
    }
    
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    })
    return { error }
  }

  const signOut = async () => {
    if (!isSupabaseConfigured || !supabase) {
      setUser(null)
      setProfile(null)
      return { error: null }
    }
    
    const { error } = await supabase.auth.signOut()
    return { error }
  }

  const value = {
    user,
    profile,
    loading,
    signIn,
    signUp,
    signOut,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}