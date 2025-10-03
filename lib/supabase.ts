import { createClient } from '@supabase/supabase-js'
import { Database } from './database.types'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

// Check if Supabase is properly configured
const isSupabaseConfigured = 
  process.env.NEXT_PUBLIC_SUPABASE_URL && 
  process.env.NEXT_PUBLIC_SUPABASE_URL !== '' &&
  process.env.NEXT_PUBLIC_SUPABASE_URL !== 'your_supabase_url' &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY && 
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY !== '' &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY !== 'your_supabase_anon_key'

// Only create client if properly configured
export const supabase = isSupabaseConfigured 
  ? createClient<Database>(supabaseUrl, supabaseAnonKey)
  : null as any

// Auth helpers
export const signUp = async (email: string, password: string, fullName: string) => {
  if (!isSupabaseConfigured) {
    console.warn('Supabase is not configured. Please set up your environment variables.')
    return { data: null, error: { message: 'Supabase is not configured. Please connect to Supabase first.' } }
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
  return { data, error }
}

export const signIn = async (email: string, password: string) => {
  if (!isSupabaseConfigured) {
    console.warn('Supabase is not configured. Please set up your environment variables.')
    
    // For demo purposes, simulate successful login with demo credentials
    if ((email === 'demo@customer.com' && password === 'password123') ||
        (email === 'admin@stylehub.com' && password === 'admin123')) {
      const mockUser = {
        id: email === 'demo@customer.com' ? '11111111-1111-1111-1111-111111111111' : '22222222-2222-2222-2222-222222222222',
        email: email,
        user_metadata: {
          full_name: email === 'demo@customer.com' ? 'Demo Customer' : 'StyleHub Admin'
        }
      }
      return { 
        data: { user: mockUser, session: { user: mockUser, access_token: 'demo-token' } }, 
        error: null 
      }
    }
    
    return { data: null, error: { message: 'Invalid demo credentials. Use demo@customer.com/password123 or admin@stylehub.com/admin123' } }
  }
  
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  return { data, error }
}

export const signOut = async () => {
  if (!isSupabaseConfigured) {
    console.warn('Supabase is not configured. Please set up your environment variables.')
    return { error: { message: 'Supabase is not configured. Please connect to Supabase first.' } }
  }
  
  const { error } = await supabase.auth.signOut()
  return { error }
}

export const getCurrentUser = async () => {
  if (!isSupabaseConfigured) {
    console.warn('Supabase is not configured. Please set up your environment variables.')
    return { user: null, error: { message: 'Supabase is not configured. Please connect to Supabase first.' } }
  }
  
  const { data: { user }, error } = await supabase.auth.getUser()
  return { user, error }
}

export const getUserProfile = async (userId: string) => {
  if (!isSupabaseConfigured) {
    console.warn('Supabase is not configured. Please set up your environment variables.')
    return { data: null, error: { message: 'Supabase is not configured. Please connect to Supabase first.' } }
  }
  
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()
  return { data, error }
}

// Export configuration status for components to check
export { isSupabaseConfigured }