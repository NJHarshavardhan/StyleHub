'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Search } from 'lucide-react'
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

export default function SearchPage() {
  const searchParams = useSearchParams()
  const query = searchParams.get('q') || ''
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (query) {
      searchProducts(query)
    } else {
      setProducts([])
      setLoading(false)
    }
  }, [query])

  const searchProducts = async (searchQuery: string) => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      const { data, error } = await supabase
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
        .eq('is_active', true)
        .ilike('name', `%${searchQuery}%`)
        .order('name')

      if (error) {
        console.error('Error searching products:', error)
        return
      }

      setProducts(data as Product[])
    } catch (error) {
      console.error('Error searching products:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="h-8 bg-gray-200 rounded animate-pulse mb-8 w-1/3"></div>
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

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          {query ? `Search Results for "${query}"` : 'Search Products'}
        </h1>
        <p className="text-gray-600">
          {products.length} {products.length === 1 ? 'product' : 'products'} found
        </p>
      </div>

      {!query ? (
        <div className="text-center py-12">
          <Search className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Start searching</h3>
          <p className="text-gray-600">
            Use the search bar above to find products you're looking for.
          </p>
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-12">
          <Search className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No products found</h3>
          <p className="text-gray-600">
            Try adjusting your search terms or browse our categories.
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