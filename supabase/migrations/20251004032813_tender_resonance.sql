/*
  # Complete Supabase Setup with Demo Users and Data
  
  This script sets up:
  1. All database tables with proper relationships
  2. Row Level Security (RLS) policies
  3. Demo users for authentication testing
  4. Sample data for products, categories, and collections
  5. Automatic functions and triggers
  
  Run this complete SQL script in your Supabase SQL Editor.
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create profiles table for extended user data
CREATE TABLE IF NOT EXISTS profiles (
  id uuid REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  email text UNIQUE NOT NULL,
  full_name text,
  role text DEFAULT 'customer' CHECK (role IN ('admin', 'customer')),
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Create categories table
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  image_url text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

-- Create products table
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  category_id uuid REFERENCES categories(id),
  base_price decimal(10,2) NOT NULL,
  is_active boolean DEFAULT true,
  featured boolean DEFAULT false,
  meta_title text,
  meta_description text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- Create product_variants table for sizes, colors, and inventory
CREATE TABLE IF NOT EXISTS product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES products(id) ON DELETE CASCADE,
  size text NOT NULL,
  color text NOT NULL,
  color_code text, -- Hex color code
  price_adjustment decimal(10,2) DEFAULT 0,
  stock_quantity integer DEFAULT 0,
  sku text UNIQUE,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  UNIQUE(product_id, size, color)
);

ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;

-- Create product_images table
CREATE TABLE IF NOT EXISTS product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES products(id) ON DELETE CASCADE,
  variant_id uuid REFERENCES product_variants(id) ON DELETE SET NULL,
  url text NOT NULL,
  alt_text text,
  is_primary boolean DEFAULT false,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;

-- Create collections table
CREATE TABLE IF NOT EXISTS collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  image_url text,
  is_active boolean DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE collections ENABLE ROW LEVEL SECURITY;

-- Create collection_products junction table
CREATE TABLE IF NOT EXISTS collection_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id uuid REFERENCES collections(id) ON DELETE CASCADE,
  product_id uuid REFERENCES products(id) ON DELETE CASCADE,
  sort_order integer DEFAULT 0,
  UNIQUE(collection_id, product_id)
);

ALTER TABLE collection_products ENABLE ROW LEVEL SECURITY;

-- Create cart_items table
CREATE TABLE IF NOT EXISTS cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid REFERENCES products(id) ON DELETE CASCADE,
  variant_id uuid REFERENCES product_variants(id) ON DELETE CASCADE,
  quantity integer NOT NULL CHECK (quantity > 0),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, variant_id)
);

ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;

-- Create wishlist_items table
CREATE TABLE IF NOT EXISTS wishlist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid REFERENCES products(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, product_id)
);

ALTER TABLE wishlist_items ENABLE ROW LEVEL SECURITY;

-- Create orders table
CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  order_number text UNIQUE NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  total_amount decimal(10,2) NOT NULL,
  currency text DEFAULT 'USD',
  shipping_address jsonb,
  billing_address jsonb,
  payment_status text DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- Create order_items table
CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES products(id),
  variant_id uuid REFERENCES product_variants(id),
  quantity integer NOT NULL,
  unit_price decimal(10,2) NOT NULL,
  total_price decimal(10,2) NOT NULL,
  product_snapshot jsonb, -- Store product details at time of order
  created_at timestamptz DEFAULT now()
);

ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- Create payments table
CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES orders(id) ON DELETE CASCADE,
  stripe_payment_intent_id text UNIQUE,
  amount decimal(10,2) NOT NULL,
  currency text DEFAULT 'USD',
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'succeeded', 'failed', 'cancelled')),
  payment_method text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Create a security definer function to check if current user is admin
-- This bypasses RLS and prevents infinite recursion
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$;

-- Create RLS policies

-- Profiles policies
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (is_admin());

-- Categories policies (public read, admin write)
CREATE POLICY "Anyone can view categories"
  ON categories FOR SELECT
  TO authenticated, anon
  USING (true);

CREATE POLICY "Admins can manage categories"
  ON categories FOR ALL
  TO authenticated
  USING (is_admin());

-- Products policies (public read, admin write)
CREATE POLICY "Anyone can view active products"
  ON products FOR SELECT
  TO authenticated, anon
  USING (is_active = true);

CREATE POLICY "Admins can manage products"
  ON products FOR ALL
  TO authenticated
  USING (is_admin());

-- Product variants policies
CREATE POLICY "Anyone can view active variants"
  ON product_variants FOR SELECT
  TO authenticated, anon
  USING (is_active = true);

CREATE POLICY "Admins can manage variants"
  ON product_variants FOR ALL
  TO authenticated
  USING (is_admin());

-- Product images policies
CREATE POLICY "Anyone can view product images"
  ON product_images FOR SELECT
  TO authenticated, anon
  USING (true);

CREATE POLICY "Admins can manage product images"
  ON product_images FOR ALL
  TO authenticated
  USING (is_admin());

-- Collections policies
CREATE POLICY "Anyone can view active collections"
  ON collections FOR SELECT
  TO authenticated, anon
  USING (is_active = true);

CREATE POLICY "Admins can manage collections"
  ON collections FOR ALL
  TO authenticated
  USING (is_admin());

-- Collection products policies
CREATE POLICY "Anyone can view collection products"
  ON collection_products FOR SELECT
  TO authenticated, anon
  USING (true);

CREATE POLICY "Admins can manage collection products"
  ON collection_products FOR ALL
  TO authenticated
  USING (is_admin());

-- Cart items policies
CREATE POLICY "Users can manage own cart"
  ON cart_items FOR ALL
  TO authenticated
  USING (auth.uid() = user_id);

-- Wishlist items policies
CREATE POLICY "Users can manage own wishlist"
  ON wishlist_items FOR ALL
  TO authenticated
  USING (auth.uid() = user_id);

-- Orders policies
CREATE POLICY "Users can view own orders"
  ON orders FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all orders"
  ON orders FOR SELECT
  TO authenticated
  USING (is_admin());

CREATE POLICY "Users can create orders"
  ON orders FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can manage orders"
  ON orders FOR ALL
  TO authenticated
  USING (is_admin());

-- Order items policies
CREATE POLICY "Users can view own order items"
  ON order_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_items.order_id AND orders.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all order items"
  ON order_items FOR SELECT
  TO authenticated
  USING (is_admin());

-- Payments policies
CREATE POLICY "Users can view own payments"
  ON payments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = payments.order_id AND orders.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all payments"
  ON payments FOR SELECT
  TO authenticated
  USING (is_admin());

-- Functions for automatic profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'full_name', '')
  );
  RETURN new;
END;
$$;

-- Trigger for automatic profile creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Function to generate order numbers
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  order_num text;
BEGIN
  order_num := 'ORD-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(FLOOR(RANDOM() * 10000)::text, 4, '0');
  RETURN order_num;
END;
$$;

-- Insert sample data

-- Insert categories
INSERT INTO categories (id, name, slug, description, image_url) VALUES
  ('550e8400-e29b-41d4-a716-446655440001', 'Shirts', 'shirts', 'Premium quality shirts for all occasions', 'https://images.pexels.com/photos/996329/pexels-photo-996329.jpeg'),
  ('550e8400-e29b-41d4-a716-446655440002', 'Pants', 'pants', 'Comfortable and stylish pants for everyday wear', 'https://images.pexels.com/photos/1598507/pexels-photo-1598507.jpeg')
ON CONFLICT (slug) DO NOTHING;

-- Insert sample shirt products
INSERT INTO products (id, name, slug, description, category_id, base_price, featured) VALUES
  ('550e8400-e29b-41d4-a716-446655440011', 'Classic Cotton Shirt', 'classic-cotton-shirt', 'A timeless cotton shirt perfect for both casual and formal occasions. Made from 100% organic cotton with a comfortable fit.', '550e8400-e29b-41d4-a716-446655440001', 59.99, true),
  ('550e8400-e29b-41d4-a716-446655440012', 'Premium Linen Shirt', 'premium-linen-shirt', 'Lightweight and breathable linen shirt ideal for summer. Features a relaxed fit and natural texture.', '550e8400-e29b-41d4-a716-446655440001', 79.99, false)
ON CONFLICT (slug) DO NOTHING;

-- Insert sample pants products
INSERT INTO products (id, name, slug, description, category_id, base_price, featured) VALUES
  ('550e8400-e29b-41d4-a716-446655440013', 'Slim Fit Chinos', 'slim-fit-chinos', 'Versatile chino pants with a modern slim fit. Perfect for office wear or casual outings.', '550e8400-e29b-41d4-a716-446655440002', 89.99, true),
  ('550e8400-e29b-41d4-a716-446655440014', 'Comfortable Jeans', 'comfortable-jeans', 'Classic straight-leg jeans made from premium denim. Comfortable all-day wear with a timeless style.', '550e8400-e29b-41d4-a716-446655440002', 99.99, false)
ON CONFLICT (slug) DO NOTHING;

-- Insert product variants for Classic Cotton Shirt
INSERT INTO product_variants (id, product_id, size, color, color_code, stock_quantity, sku) VALUES
  ('550e8400-e29b-41d4-a716-446655440021', '550e8400-e29b-41d4-a716-446655440011', 'S', 'White', '#FFFFFF', 25, 'CCS-S-WHT'),
  ('550e8400-e29b-41d4-a716-446655440022', '550e8400-e29b-41d4-a716-446655440011', 'M', 'White', '#FFFFFF', 30, 'CCS-M-WHT'),
  ('550e8400-e29b-41d4-a716-446655440023', '550e8400-e29b-41d4-a716-446655440011', 'L', 'White', '#FFFFFF', 20, 'CCS-L-WHT'),
  ('550e8400-e29b-41d4-a716-446655440024', '550e8400-e29b-41d4-a716-446655440011', 'S', 'Blue', '#4A90E2', 20, 'CCS-S-BLU'),
  ('550e8400-e29b-41d4-a716-446655440025', '550e8400-e29b-41d4-a716-446655440011', 'M', 'Blue', '#4A90E2', 25, 'CCS-M-BLU'),
  ('550e8400-e29b-41d4-a716-446655440026', '550e8400-e29b-41d4-a716-446655440011', 'L', 'Blue', '#4A90E2', 15, 'CCS-L-BLU')
ON CONFLICT (sku) DO NOTHING;

-- Insert product variants for Premium Linen Shirt
INSERT INTO product_variants (id, product_id, size, color, color_code, stock_quantity, sku) VALUES
  ('550e8400-e29b-41d4-a716-446655440031', '550e8400-e29b-41d4-a716-446655440012', 'S', 'Beige', '#F5E6D3', 15, 'PLS-S-BEI'),
  ('550e8400-e29b-41d4-a716-446655440032', '550e8400-e29b-41d4-a716-446655440012', 'M', 'Beige', '#F5E6D3', 20, 'PLS-M-BEI'),
  ('550e8400-e29b-41d4-a716-446655440033', '550e8400-e29b-41d4-a716-446655440012', 'L', 'Beige', '#F5E6D3', 18, 'PLS-L-BEI'),
  ('550e8400-e29b-41d4-a716-446655440034', '550e8400-e29b-41d4-a716-446655440012', 'S', 'Navy', '#2E3A4A', 12, 'PLS-S-NAV'),
  ('550e8400-e29b-41d4-a716-446655440035', '550e8400-e29b-41d4-a716-446655440012', 'M', 'Navy', '#2E3A4A', 16, 'PLS-M-NAV')
ON CONFLICT (sku) DO NOTHING;

-- Insert product variants for Slim Fit Chinos
INSERT INTO product_variants (id, product_id, size, color, color_code, stock_quantity, sku) VALUES
  ('550e8400-e29b-41d4-a716-446655440041', '550e8400-e29b-41d4-a716-446655440013', '30', 'Khaki', '#C3B091', 20, 'SFC-30-KHA'),
  ('550e8400-e29b-41d4-a716-446655440042', '550e8400-e29b-41d4-a716-446655440013', '32', 'Khaki', '#C3B091', 25, 'SFC-32-KHA'),
  ('550e8400-e29b-41d4-a716-446655440043', '550e8400-e29b-41d4-a716-446655440013', '34', 'Khaki', '#C3B091', 22, 'SFC-34-KHA'),
  ('550e8400-e29b-41d4-a716-446655440044', '550e8400-e29b-41d4-a716-446655440013', '30', 'Navy', '#2E3A4A', 18, 'SFC-30-NAV'),
  ('550e8400-e29b-41d4-a716-446655440045', '550e8400-e29b-41d4-a716-446655440013', '32', 'Navy', '#2E3A4A', 20, 'SFC-32-NAV')
ON CONFLICT (sku) DO NOTHING;

-- Insert product variants for Comfortable Jeans
INSERT INTO product_variants (id, product_id, size, color, color_code, stock_quantity, sku) VALUES
  ('550e8400-e29b-41d4-a716-446655440051', '550e8400-e29b-41d4-a716-446655440014', '30', 'Dark Blue', '#1B263B', 15, 'CJ-30-DBL'),
  ('550e8400-e29b-41d4-a716-446655440052', '550e8400-e29b-41d4-a716-446655440014', '32', 'Dark Blue', '#1B263B', 20, 'CJ-32-DBL'),
  ('550e8400-e29b-41d4-a716-446655440053', '550e8400-e29b-41d4-a716-446655440014', '34', 'Dark Blue', '#1B263B', 18, 'CJ-34-DBL'),
  ('550e8400-e29b-41d4-a716-446655440054', '550e8400-e29b-41d4-a716-446655440014', '32', 'Light Blue', '#6BA6CD', 12, 'CJ-32-LBL')
ON CONFLICT (sku) DO NOTHING;

-- Insert product images
INSERT INTO product_images (product_id, url, alt_text, is_primary, sort_order) VALUES
  -- Classic Cotton Shirt images
  ('550e8400-e29b-41d4-a716-446655440011', 'https://images.pexels.com/photos/996329/pexels-photo-996329.jpeg', 'Classic Cotton Shirt - Front View', true, 1),
  ('550e8400-e29b-41d4-a716-446655440011', 'https://images.pexels.com/photos/8346892/pexels-photo-8346892.jpeg', 'Classic Cotton Shirt - Side View', false, 2),
  
  -- Premium Linen Shirt images
  ('550e8400-e29b-41d4-a716-446655440012', 'https://images.pexels.com/photos/7679720/pexels-photo-7679720.jpeg', 'Premium Linen Shirt - Front View', true, 1),
  ('550e8400-e29b-41d4-a716-446655440012', 'https://images.pexels.com/photos/8346897/pexels-photo-8346897.jpeg', 'Premium Linen Shirt - Detail View', false, 2),
  
  -- Slim Fit Chinos images
  ('550e8400-e29b-41d4-a716-446655440013', 'https://images.pexels.com/photos/1598507/pexels-photo-1598507.jpeg', 'Slim Fit Chinos - Front View', true, 1),
  ('550e8400-e29b-41d4-a716-446655440013', 'https://images.pexels.com/photos/8346891/pexels-photo-8346891.jpeg', 'Slim Fit Chinos - Side View', false, 2),
  
  -- Comfortable Jeans images
  ('550e8400-e29b-41d4-a716-446655440014', 'https://images.pexels.com/photos/1598505/pexels-photo-1598505.jpeg', 'Comfortable Jeans - Front View', true, 1),
  ('550e8400-e29b-41d4-a716-446655440014', 'https://images.pexels.com/photos/7679721/pexels-photo-7679721.jpeg', 'Comfortable Jeans - Back View', false, 2);

-- Create collections
INSERT INTO collections (id, name, slug, description, image_url) VALUES
  ('550e8400-e29b-41d4-a716-446655440061', 'Featured Products', 'featured', 'Our most popular and trending items', 'https://images.pexels.com/photos/996329/pexels-photo-996329.jpeg'),
  ('550e8400-e29b-41d4-a716-446655440062', 'New Arrivals', 'new-arrivals', 'Latest additions to our catalog', 'https://images.pexels.com/photos/7679720/pexels-photo-7679720.jpeg')
ON CONFLICT (slug) DO NOTHING;

-- Add featured products to collection
INSERT INTO collection_products (collection_id, product_id, sort_order) VALUES
  ('550e8400-e29b-41d4-a716-446655440061', '550e8400-e29b-41d4-a716-446655440011', 1),
  ('550e8400-e29b-41d4-a716-446655440061', '550e8400-e29b-41d4-a716-446655440013', 2)
ON CONFLICT (collection_id, product_id) DO NOTHING;

-- Create demo user profiles (these will be linked to auth users when they sign up)
INSERT INTO profiles (id, email, full_name, role) VALUES
  ('11111111-1111-1111-1111-111111111111', 'demo@customer.com', 'Demo Customer', 'customer'),
  ('22222222-2222-2222-2222-222222222222', 'admin@stylehub.com', 'StyleHub Admin', 'admin')
ON CONFLICT (email) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  role = EXCLUDED.role;

-- Create some sample orders for the demo customer
INSERT INTO orders (id, user_id, order_number, status, total_amount, payment_status, created_at) VALUES
  ('550e8400-e29b-41d4-a716-446655440071', '11111111-1111-1111-1111-111111111111', 'ORD-20241201-0001', 'delivered', 149.98, 'paid', now() - interval '7 days'),
  ('550e8400-e29b-41d4-a716-446655440072', '11111111-1111-1111-1111-111111111111', 'ORD-20241205-0002', 'processing', 89.99, 'paid', now() - interval '2 days')
ON CONFLICT (order_number) DO NOTHING;

-- Create order items for the sample orders
INSERT INTO order_items (order_id, product_id, variant_id, quantity, unit_price, total_price) VALUES
  ('550e8400-e29b-41d4-a716-446655440071', '550e8400-e29b-41d4-a716-446655440011', '550e8400-e29b-41d4-a716-446655440022', 1, 59.99, 59.99),
  ('550e8400-e29b-41d4-a716-446655440071', '550e8400-e29b-41d4-a716-446655440013', '550e8400-e29b-41d4-a716-446655440042', 1, 89.99, 89.99),
  ('550e8400-e29b-41d4-a716-446655440072', '550e8400-e29b-41d4-a716-446655440013', '550e8400-e29b-41d4-a716-446655440044', 1, 89.99, 89.99);

-- Add some items to demo customer's wishlist
INSERT INTO wishlist_items (user_id, product_id) VALUES
  ('11111111-1111-1111-1111-111111111111', '550e8400-e29b-41d4-a716-446655440012'),
  ('11111111-1111-1111-1111-111111111111', '550e8400-e29b-41d4-a716-446655440014')
ON CONFLICT (user_id, product_id) DO NOTHING;