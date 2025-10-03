/*
  # Seed Sample Data for E-commerce Platform

  1. Categories
    - Create shirt and pants categories
  
  2. Sample Products
    - Add sample shirts and pants with variants
    - Include product images and descriptions
  
  3. Collections
    - Create featured and seasonal collections
*/

-- Insert categories
INSERT INTO categories (id, name, slug, description, image_url) VALUES
  (gen_random_uuid(), 'Shirts', 'shirts', 'Premium quality shirts for all occasions', 'https://images.pexels.com/photos/996329/pexels-photo-996329.jpeg'),
  (gen_random_uuid(), 'Pants', 'pants', 'Comfortable and stylish pants for everyday wear', 'https://images.pexels.com/photos/1598507/pexels-photo-1598507.jpeg');

-- Get category IDs for reference
DO $$
DECLARE
  shirts_cat_id uuid;
  pants_cat_id uuid;
  product_1_id uuid;
  product_2_id uuid;
  product_3_id uuid;
  product_4_id uuid;
  variant_1_id uuid;
  variant_2_id uuid;
  variant_3_id uuid;
  variant_4_id uuid;
  collection_1_id uuid;
BEGIN
  -- Get category IDs
  SELECT id INTO shirts_cat_id FROM categories WHERE slug = 'shirts';
  SELECT id INTO pants_cat_id FROM categories WHERE slug = 'pants';

  -- Insert sample shirt products
  INSERT INTO products (id, name, slug, description, category_id, base_price, featured) VALUES
    (gen_random_uuid(), 'Classic Cotton Shirt', 'classic-cotton-shirt', 'A timeless cotton shirt perfect for both casual and formal occasions. Made from 100% organic cotton with a comfortable fit.', shirts_cat_id, 59.99, true),
    (gen_random_uuid(), 'Premium Linen Shirt', 'premium-linen-shirt', 'Lightweight and breathable linen shirt ideal for summer. Features a relaxed fit and natural texture.', shirts_cat_id, 79.99, false);

  -- Insert sample pants products
  INSERT INTO products (id, name, slug, description, category_id, base_price, featured) VALUES
    (gen_random_uuid(), 'Slim Fit Chinos', 'slim-fit-chinos', 'Versatile chino pants with a modern slim fit. Perfect for office wear or casual outings.', pants_cat_id, 89.99, true),
    (gen_random_uuid(), 'Comfortable Jeans', 'comfortable-jeans', 'Classic straight-leg jeans made from premium denim. Comfortable all-day wear with a timeless style.', pants_cat_id, 99.99, false);

  -- Get product IDs for variants
  SELECT id INTO product_1_id FROM products WHERE slug = 'classic-cotton-shirt';
  SELECT id INTO product_2_id FROM products WHERE slug = 'premium-linen-shirt';
  SELECT id INTO product_3_id FROM products WHERE slug = 'slim-fit-chinos';
  SELECT id INTO product_4_id FROM products WHERE slug = 'comfortable-jeans';

  -- Insert product variants for Classic Cotton Shirt
  INSERT INTO product_variants (id, product_id, size, color, color_code, stock_quantity, sku) VALUES
    (gen_random_uuid(), product_1_id, 'S', 'White', '#FFFFFF', 25, 'CCS-S-WHT'),
    (gen_random_uuid(), product_1_id, 'M', 'White', '#FFFFFF', 30, 'CCS-M-WHT'),
    (gen_random_uuid(), product_1_id, 'L', 'White', '#FFFFFF', 20, 'CCS-L-WHT'),
    (gen_random_uuid(), product_1_id, 'S', 'Blue', '#4A90E2', 20, 'CCS-S-BLU'),
    (gen_random_uuid(), product_1_id, 'M', 'Blue', '#4A90E2', 25, 'CCS-M-BLU'),
    (gen_random_uuid(), product_1_id, 'L', 'Blue', '#4A90E2', 15, 'CCS-L-BLU');

  -- Insert product variants for Premium Linen Shirt
  INSERT INTO product_variants (id, product_id, size, color, color_code, stock_quantity, sku) VALUES
    (gen_random_uuid(), product_2_id, 'S', 'Beige', '#F5E6D3', 15, 'PLS-S-BEI'),
    (gen_random_uuid(), product_2_id, 'M', 'Beige', '#F5E6D3', 20, 'PLS-M-BEI'),
    (gen_random_uuid(), product_2_id, 'L', 'Beige', '#F5E6D3', 18, 'PLS-L-BEI'),
    (gen_random_uuid(), product_2_id, 'S', 'Navy', '#2E3A4A', 12, 'PLS-S-NAV'),
    (gen_random_uuid(), product_2_id, 'M', 'Navy', '#2E3A4A', 16, 'PLS-M-NAV');

  -- Insert product variants for Slim Fit Chinos
  INSERT INTO product_variants (id, product_id, size, color, color_code, stock_quantity, sku) VALUES
    (gen_random_uuid(), product_3_id, '30', 'Khaki', '#C3B091', 20, 'SFC-30-KHA'),
    (gen_random_uuid(), product_3_id, '32', 'Khaki', '#C3B091', 25, 'SFC-32-KHA'),
    (gen_random_uuid(), product_3_id, '34', 'Khaki', '#C3B091', 22, 'SFC-34-KHA'),
    (gen_random_uuid(), product_3_id, '30', 'Navy', '#2E3A4A', 18, 'SFC-30-NAV'),
    (gen_random_uuid(), product_3_id, '32', 'Navy', '#2E3A4A', 20, 'SFC-32-NAV');

  -- Insert product variants for Comfortable Jeans
  INSERT INTO product_variants (id, product_id, size, color, color_code, stock_quantity, sku) VALUES
    (gen_random_uuid(), product_4_id, '30', 'Dark Blue', '#1B263B', 15, 'CJ-30-DBL'),
    (gen_random_uuid(), product_4_id, '32', 'Dark Blue', '#1B263B', 20, 'CJ-32-DBL'),
    (gen_random_uuid(), product_4_id, '34', 'Dark Blue', '#1B263B', 18, 'CJ-34-DBL'),
    (gen_random_uuid(), product_4_id, '32', 'Light Blue', '#6BA6CD', 12, 'CJ-32-LBL');

  -- Insert product images
  INSERT INTO product_images (product_id, url, alt_text, is_primary, sort_order) VALUES
    -- Classic Cotton Shirt images
    (product_1_id, 'https://images.pexels.com/photos/996329/pexels-photo-996329.jpeg', 'Classic Cotton Shirt - Front View', true, 1),
    (product_1_id, 'https://images.pexels.com/photos/8346892/pexels-photo-8346892.jpeg', 'Classic Cotton Shirt - Side View', false, 2),
    
    -- Premium Linen Shirt images
    (product_2_id, 'https://images.pexels.com/photos/7679720/pexels-photo-7679720.jpeg', 'Premium Linen Shirt - Front View', true, 1),
    (product_2_id, 'https://images.pexels.com/photos/8346897/pexels-photo-8346897.jpeg', 'Premium Linen Shirt - Detail View', false, 2),
    
    -- Slim Fit Chinos images
    (product_3_id, 'https://images.pexels.com/photos/1598507/pexels-photo-1598507.jpeg', 'Slim Fit Chinos - Front View', true, 1),
    (product_3_id, 'https://images.pexels.com/photos/8346891/pexels-photo-8346891.jpeg', 'Slim Fit Chinos - Side View', false, 2),
    
    -- Comfortable Jeans images
    (product_4_id, 'https://images.pexels.com/photos/1598505/pexels-photo-1598505.jpeg', 'Comfortable Jeans - Front View', true, 1),
    (product_4_id, 'https://images.pexels.com/photos/7679721/pexels-photo-7679721.jpeg', 'Comfortable Jeans - Back View', false, 2);

  -- Create collections
  INSERT INTO collections (id, name, slug, description, image_url) VALUES
    (gen_random_uuid(), 'Featured Products', 'featured', 'Our most popular and trending items', 'https://images.pexels.com/photos/996329/pexels-photo-996329.jpeg'),
    (gen_random_uuid(), 'New Arrivals', 'new-arrivals', 'Latest additions to our catalog', 'https://images.pexels.com/photos/7679720/pexels-photo-7679720.jpeg');

  -- Get collection IDs
  SELECT id INTO collection_1_id FROM collections WHERE slug = 'featured';

  -- Add featured products to collection
  INSERT INTO collection_products (collection_id, product_id, sort_order) VALUES
    (collection_1_id, product_1_id, 1),
    (collection_1_id, product_3_id, 2);

  -- Create an admin user (Note: This would normally be done through Supabase Auth)
  -- For demo purposes, we'll just insert a profile that can be linked to an auth user
  INSERT INTO profiles (id, email, full_name, role) VALUES
    ('00000000-0000-0000-0000-000000000001', 'admin@stylehub.com', 'Admin User', 'admin');

END $$;