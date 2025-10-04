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

interface Collection {
  id: string
  name: string
  slug: string
  description: string | null
}

export default function CollectionDetailPage() {
  const params = useParams()
  const [collection, setCollection] = useState<Collection | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (params.slug) {
      loadCollectionAndProducts(params.slug as string)
    }
  }, [params.slug])

  const loadCollectionAndProducts = async (slug: string) => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false)
      return
    }

    try {
      // Load collection
      const { data: collectionData, error: collectionError } = await supabase
        .from('collections')
        .select('*')
        .eq('slug', slug)
        .eq('is_active', true)
        .single()

      if (collectionError) {
        console.error('Error loading collection:', collectionError)
        setLoading(false)
        return
      }

      setCollection(collectionData as Collection)

      // Load products in this collection
      const { data: collectionProducts, error: productsError } = await supabase
        .from('collection_products')
        .select(`
          products (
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
          )
        `)
        .eq('collection_id', (collectionData as Collection).id) 
        .order('sort_order')

      if (productsError) {
        console.error('Error loading collection products:', productsError)
        return
      }

      const products = (collectionProducts as any[]).map(cp => cp.products).filter(Boolean) as Product[]
      setProducts(products)
    } catch (error) {
      console.error('Error loading collection and products:', error)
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

  if (!collection) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-2xl font-bold mb-4">Collection Not Found</h1>
        <p className="text-gray-600">The collection you're looking for doesn't exist.</p>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{collection.name}</h1>
        {collection.description && (
          <p className="text-gray-600 max-w-2xl">{collection.description}</p>
        )}
        <p className="text-sm text-gray-500 mt-2">
          {products.length} {products.length === 1 ? 'product' : 'products'} in this collection
        </p>
      </div>

      {products.length === 0 ? (
        <div className="text-center py-12">
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No products found</h3>
          <p className="text-gray-600">
            This collection is currently empty. Check back soon for new additions!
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