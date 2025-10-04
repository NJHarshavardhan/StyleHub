'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Filter, SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { ProductCard } from '@/components/products/ProductCard'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'

interface Product {
  id: string
  name: string
  slug: string
  base_price: number
  featured: boolean
  product_images: Array<{
    url: string
    alt_text: string | null
  }>
  product_variants: Array<{
    id: string
    size: string
    color: string
    color_code: string | null
    stock_quantity: number
  }>
  categories: {
    name: string
    slug: string
  } | null
}

interface Category {
  id: string
  name: string
  slug: string
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [sortBy, setSortBy] = useState('name')
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [selectedSizes, setSelectedSizes] = useState<string[]>([])
  const [selectedColors, setSelectedColors] = useState<string[]>([])
  const [priceRange, setPriceRange] = useState([0, 200])
  const [featuredOnly, setFeaturedOnly] = useState(false)
  
  const searchParams = useSearchParams()
  const searchQuery = searchParams.get('q') || ''

  useEffect(() => {
    loadProducts()
    loadCategories()
  }, [searchQuery, sortBy, selectedCategories, selectedSizes, selectedColors, priceRange, featuredOnly])

  const loadCategories = async () => {
    if (!isSupabaseConfigured || !supabase) {
      return
    }
    
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('id, name, slug')
        .order('name')

      if (error) {
        console.error('Error loading categories:', error)
        return
      }

      setCategories(data)
    } catch (error) {
      console.error('Error loading categories:', error)
    }
  }

  const loadProducts = async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false)
      return
    }
    
    setLoading(true)
    try {
      let query = supabase
        .from('products')
        .select(`
          id,
          name,
          slug,
          base_price,
          featured,
          product_images (
            url,
            alt_text
          ),
          product_variants (
            id,
            size,
            color,
            color_code,
            stock_quantity
          ),
          categories (
            name,
            slug
          )
        `)
        .eq('is_active', true)

      // Search filter
      if (searchQuery) {
        query = query.ilike('name', `%${searchQuery}%`)
      }

      // Category filter
      if (selectedCategories.length > 0) {
        const categoryIds = categories
          .filter(cat => selectedCategories.includes(cat.slug))
          .map(cat => cat.id)
        
        if (categoryIds.length > 0) {
          query = query.in('category_id', categoryIds)
        }
      }

      // Price filter
      query = query
        .gte('base_price', priceRange[0])
        .lte('base_price', priceRange[1])

      // Featured filter
      if (featuredOnly) {
        query = query.eq('featured', true)
      }

      // Sorting
      switch (sortBy) {
        case 'price_low':
          query = query.order('base_price', { ascending: true })
          break
        case 'price_high':
          query = query.order('base_price', { ascending: false })
          break
        case 'featured':
          query = query.order('featured', { ascending: false }).order('name')
          break
        default:
          query = query.order('name')
      }

      const { data, error } = await query

      if (error) {
        console.error('Error loading products:', error)
        return
      }

      let filteredProducts = data as Product[]

      // Client-side filters for variants
      if (selectedSizes.length > 0) {
        filteredProducts = filteredProducts.filter(product =>
          product.product_variants.some(variant =>
            selectedSizes.includes(variant.size)
          )
        )
      }

      if (selectedColors.length > 0) {
        filteredProducts = filteredProducts.filter(product =>
          product.product_variants.some(variant =>
            selectedColors.includes(variant.color.toLowerCase())
          )
        )
      }

      setProducts(filteredProducts)
    } catch (error) {
      console.error('Error loading products:', error)
    } finally {
      setLoading(false)
    }
  }

  const clearFilters = () => {
    setSelectedCategories([])
    setSelectedSizes([])
    setSelectedColors([])
    setPriceRange([0, 200])
    setFeaturedOnly(false)
  }

  const availableSizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '28', '30', '32', '34', '36', '38']
  const availableColors = ['white', 'black', 'gray', 'blue', 'navy', 'red', 'green', 'brown', 'beige', 'khaki']

  const FilterContent = () => (
    <div className="space-y-6">
      {/* Categories */}
      <div>
        <h3 className="text-lg font-semibold mb-3">Categories</h3>
        <div className="space-y-2">
          {categories.map((category) => (
            <div key={category.id} className="flex items-center space-x-2">
              <Checkbox
                id={`category-${category.slug}`}
                checked={selectedCategories.includes(category.slug)}
                onCheckedChange={(checked) => {
                  if (checked) {
                    setSelectedCategories([...selectedCategories, category.slug])
                  } else {
                    setSelectedCategories(selectedCategories.filter(c => c !== category.slug))
                  }
                }}
              />
              <Label htmlFor={`category-${category.slug}`}>{category.name}</Label>
            </div>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <h3 className="text-lg font-semibold mb-3">Price Range</h3>
        <div className="px-2">
          <Slider
            value={priceRange}
            onValueChange={setPriceRange}
            max={200}
            min={0}
            step={10}
            className="w-full"
          />
          <div className="flex justify-between text-sm text-gray-600 mt-1">
            <span>${priceRange[0]}</span>
            <span>${priceRange[1]}</span>
          </div>
        </div>
      </div>

      {/* Sizes */}
      <div>
        <h3 className="text-lg font-semibold mb-3">Sizes</h3>
        <div className="grid grid-cols-3 gap-2">
          {availableSizes.map((size) => (
            <div key={size} className="flex items-center space-x-2">
              <Checkbox
                id={`size-${size}`}
                checked={selectedSizes.includes(size)}
                onCheckedChange={(checked) => {
                  if (checked) {
                    setSelectedSizes([...selectedSizes, size])
                  } else {
                    setSelectedSizes(selectedSizes.filter(s => s !== size))
                  }
                }}
              />
              <Label htmlFor={`size-${size}`} className="text-sm">{size}</Label>
            </div>
          ))}
        </div>
      </div>

      {/* Colors */}
      <div>
        <h3 className="text-lg font-semibold mb-3">Colors</h3>
        <div className="grid grid-cols-2 gap-2">
          {availableColors.map((color) => (
            <div key={color} className="flex items-center space-x-2">
              <Checkbox
                id={`color-${color}`}
                checked={selectedColors.includes(color)}
                onCheckedChange={(checked) => {
                  if (checked) {
                    setSelectedColors([...selectedColors, color])
                  } else {
                    setSelectedColors(selectedColors.filter(c => c !== color))
                  }
                }}
              />
              <Label htmlFor={`color-${color}`} className="text-sm capitalize">{color}</Label>
            </div>
          ))}
        </div>
      </div>

      {/* Featured */}
      <div className="flex items-center space-x-2">
        <Checkbox
          id="featured"
          checked={featuredOnly}
          onCheckedChange={(checked) => setFeaturedOnly(checked === true)}
        />
        <Label htmlFor="featured">Featured products only</Label>
      </div>

      <Button variant="outline" onClick={clearFilters} className="w-full">
        Clear Filters
      </Button>
    </div>
  )

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          {searchQuery ? `Search Results for "${searchQuery}"` : 'All Products'}
        </h1>
        <p className="text-gray-600">
          {loading ? 'Loading...' : `${products.length} products found`}
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Desktop Filters Sidebar */}
        <div className="hidden lg:block w-64 flex-shrink-0">
          <div className="bg-white rounded-lg border p-6 sticky top-24">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Filters</h2>
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <FilterContent />
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1">
          {/* Mobile Filters & Sort */}
          <div className="flex items-center justify-between mb-6">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" className="lg:hidden">
                  <Filter className="h-4 w-4 mr-2" />
                  Filters
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-80">
                <SheetHeader>
                  <SheetTitle>Filters</SheetTitle>
                  <SheetDescription>
                    Filter products by your preferences
                  </SheetDescription>
                </SheetHeader>
                <div className="mt-6">
                  <FilterContent />
                </div>
              </SheetContent>
            </Sheet>

            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name">Name A-Z</SelectItem>
                <SelectItem value="featured">Featured First</SelectItem>
                <SelectItem value="price_low">Price: Low to High</SelectItem>
                <SelectItem value="price_high">Price: High to Low</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Products Grid */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(9)].map((_, i) => (
                <div key={i} className="bg-white rounded-lg shadow-sm h-96 animate-pulse">
                  <div className="h-64 bg-gray-200 rounded-t-lg"></div>
                  <div className="p-4 space-y-2">
                    <div className="h-4 bg-gray-200 rounded"></div>
                    <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-gray-400 mb-4">
                <Filter className="h-16 w-16 mx-auto" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No products found</h3>
              <p className="text-gray-600 mb-4">
                Try adjusting your filters or search terms
              </p>
              <Button variant="outline" onClick={clearFilters}>
                Clear Filters
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}