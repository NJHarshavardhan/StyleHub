'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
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
}

interface Category {
  id: string
  name: string
  slug: string
  description: string | null
}

export default function CategoryPage() {
  const params = useParams()
  const [category, setCategory] = useState<Category | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (params.slug) {
      loadCategoryAndProducts(params.slug as string)
    }
  }, [params.slug])

  const loadCategoryAndProducts = async (slug: string) => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false)
      return
    }

    try {
      // Load category
      const { data: categoryData, error: categoryError } = await supabase
        .from('categories')
        .select('*')
        .eq('slug', slug)
        .single()

      if (categoryError) {
        console.error('Error loading category:', categoryError)
        setLoading(false)
        return
      }

      if (!categoryData) {
        console.error('Category not found')
        setLoading(false)
        return
      }

      if (!categoryData) {
        console.error('Category not found')
        setLoading(false)
        return
      }

      setCategory(categoryData as Category)

      // Load products in this category
      const { data: productsData, error: productsError } = await supabase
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
          )
        `)
        .eq('category_id', (categoryData as Category).id)
        .eq('is_active', true)
        .order('name')

      if (productsError) {
        console.error('Error loading products:', productsError)
        return
      }

      setProducts(productsData as Product[])
    } catch (error) {
      console.error('Error loading category and products:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="h-8 bg-gray-200 rounded animate-pulse mb-4 w-1/3"></div>
        <div className="h-4 bg-gray-200 rounded animate-pulse mb-8 w-2/3"></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="bg-white rounded-lg shadow-sm h-96 animate-pulse">
              <div className="h-64 bg-gray-200 rounded-t-lg"></div>
              <div className="p-4 space-y-2">
                <div className="h-4 bg-gray-200 rounded"></div>
                <div className="h-4 bg-gray-200 rounded w-2/3"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (!category) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-2xl font-bold mb-4">Category Not Found</h1>
        <p className="text-gray-600">The category you're looking for doesn't exist.</p>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{category.name}</h1>
        {category.description && (
          <p className="text-gray-600 max-w-2xl">{category.description}</p>
        )}
        <p className="text-sm text-gray-500 mt-2">
          {products.length} {products.length === 1 ? 'product' : 'products'} found
        </p>
      </div>

      {products.length === 0 ? (
        <div className="text-center py-12">
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No products found</h3>
          <p className="text-gray-600">
            We don't have any products in this category yet. Check back soon!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  )
}