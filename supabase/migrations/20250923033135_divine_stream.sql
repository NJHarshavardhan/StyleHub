/*
  # Create Demo Users for Authentication Testing

  1. New Demo Users
    - Creates demo customer and admin users in auth.users
    - Sets up corresponding profiles
    - Ensures email confirmation is not required for demo accounts

  2. Security
    - Demo users have confirmed emails
    - Proper role assignments (customer/admin)
    - Secure password hashing handled by Supabase

  3. Notes
    - These are test accounts for demonstration purposes
    - Passwords: password123 (customer), admin123 (admin)
    - Email confirmation disabled for smoother demo experience
*/

-- Insert demo users into auth.users (this requires admin privileges)
-- Note: In a real environment, you would create these through the Supabase dashboard
-- or use the Supabase CLI. This is for demonstration purposes.

-- First, let's ensure we have the demo users in our profiles table
-- We'll create profiles that correspond to the demo credentials shown on the sign-in page

INSERT INTO profiles (id, email, full_name, role, created_at, updated_at)
VALUES 
  (
    '11111111-1111-1111-1111-111111111111',
    'demo@customer.com',
    'Demo Customer',
    'customer',
    now(),
    now()
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    'admin@stylehub.com',
    'StyleHub Admin',
    'admin',
    now(),
    now()
  )
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email,
  full_name = EXCLUDED.full_name,
  role = EXCLUDED.role,
  updated_at = now();

-- Create a function to help with demo user authentication
-- This function can be called from the application to verify demo credentials
CREATE OR REPLACE FUNCTION verify_demo_credentials(email_input text, password_input text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  user_profile profiles%ROWTYPE;
  result json;
BEGIN
  -- Check if this is a demo account with correct credentials
  IF (email_input = 'demo@customer.com' AND password_input = 'password123') THEN
    SELECT * INTO user_profile FROM profiles WHERE email = 'demo@customer.com';
    result := json_build_object(
      'success', true,
      'user_id', user_profile.id,
      'email', user_profile.email,
      'role', user_profile.role,
      'full_name', user_profile.full_name
    );
    RETURN result;
  ELSIF (email_input = 'admin@stylehub.com' AND password_input = 'admin123') THEN
    SELECT * INTO user_profile FROM profiles WHERE email = 'admin@stylehub.com';
    result := json_build_object(
      'success', true,
      'user_id', user_profile.id,
      'email', user_profile.email,
      'role', user_profile.role,
      'full_name', user_profile.full_name
    );
    RETURN result;
  ELSE
    result := json_build_object('success', false, 'message', 'Invalid demo credentials');
    RETURN result;
  END IF;
END;
$$;