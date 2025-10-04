'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Heart, ShoppingCart } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/contexts/AuthContext'
import { useCart } from '@/contexts/CartContext'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'

interface ProductCardProps {
  product: {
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
}

export function ProductCard({ product }: ProductCardProps) {
  const { user } = useAuth()
  const { addToCart } = useCart()
  const [isWishlisted, setIsWishlisted] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const primaryImage = product.product_images.find(img => img.url) || product.product_images[0]
  const inStock = product.product_variants.some(variant => variant.stock_quantity > 0)
  
  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault()
    if (!user || !inStock) return

    // Add the first available variant
    const availableVariant = product.product_variants.find(v => v.stock_quantity > 0)
    if (availableVariant) {
      await addToCart(product.id, availableVariant.id, 1)
    }
  }

  const toggleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault()
    if (!user || !isSupabaseConfigured || !supabase) return

    setIsLoading(true)
    try {
      if (isWishlisted) {
        await supabase
          .from('wishlist_items')
          .delete()
          .eq('user_id', user.id)
          .eq('product_id', product.id)
        setIsWishlisted(false)
      } else {
        await supabase
          .from('wishlist_items')
          .insert({
            user_id: user.id,
            product_id: product.id,
          } as any)
        setIsWishlisted(true)
      }
    } catch (error) {
      console.error('Error toggling wishlist:', error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="group relative bg-white rounded-lg shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden border">
      <Link href={`/products/${product.slug}`}>
        <div className="aspect-square overflow-hidden bg-gray-100">
          {primaryImage ? (
            <Image
              src={primaryImage.url}
              alt={primaryImage.alt_text || product.name}
              width={400}
              height={400}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gray-200">
              <span className="text-gray-400">No image</span>
            </div>
          )}
          
          {/* Overlay actions */}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-200" />
          
          {/* Badges */}
          <div className="absolute top-2 left-2 flex flex-col gap-1">
            {product.featured && (
              <Badge variant="default" className="bg-blue-600">
                Featured
              </Badge>
            )}
            {!inStock && (
              <Badge variant="destructive">
                Out of Stock
              </Badge>
            )}
          </div>
        </div>

        <div className="p-4">
          <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2 group-hover:text-blue-600 transition-colors">
            {product.name}
          </h3>
          
          <div className="flex items-center justify-between">
            <span className="text-lg font-bold text-gray-900">
              ${product.base_price.toFixed(2)}
            </span>
            
            {/* Color options preview */}
            <div className="flex gap-1">
              {product.product_variants
                .slice(0, 3)
                .map((variant, index) => (
                  <div
                    key={variant.id}
                    className="w-4 h-4 rounded-full border border-gray-300"
                    style={{ 
                      backgroundColor: variant.color_code || '#ccc' 
                    }}
                    title={variant.color}
                  />
                ))}
              {product.product_variants.length > 3 && (
                <div className="w-4 h-4 rounded-full border border-gray-300 bg-gray-100 flex items-center justify-center">
                  <span className="text-xs text-gray-600">+</span>
                </div>
              )}
            </div>
          </div>
          
          {/* Size options preview */}
          <div className="flex gap-1 mt-2 flex-wrap">
            {product.product_variants
              .slice(0, 4)
              .map((variant) => (
                <Badge
                  key={variant.id}
                  variant="outline"
                  className="text-xs px-2 py-0"
                >
                  {variant.size}
                </Badge>
              ))}
            {product.product_variants.length > 4 && (
              <Badge variant="outline" className="text-xs px-2 py-0">
                +{product.product_variants.length - 4}
              </Badge>
            )}
          </div>
        </div>
      </Link>

      {/* Action buttons */}
      {user && (
        <div className="absolute top-2 right-2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <Button
            variant="secondary"
            size="sm"
            onClick={toggleWishlist}
            disabled={isLoading}
            className="p-2 h-8 w-8 bg-white/90 hover:bg-white"
          >
            <Heart 
              className={`h-4 w-4 ${isWishlisted ? 'fill-red-500 text-red-500' : 'text-gray-600'}`} 
            />
          </Button>
          
          {inStock && (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleAddToCart}
              className="p-2 h-8 w-8 bg-white/90 hover:bg-white"
            >
              <ShoppingCart className="h-4 w-4 text-gray-600" />
            </Button>
          )}
        </div>
      )}
    </div>
  )
}