'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Image from 'next/image'
import { Heart, ShoppingCart, Star, Truck, Shield, RefreshCw, Plus, Minus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { useAuth } from '@/contexts/AuthContext'
import { useCart } from '@/contexts/CartContext'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { toast } from 'sonner'

interface Product {
  id: string
  name: string
  slug: string
  description: string
  base_price: number
  featured: boolean
  product_images: Array<{
    id: string
    url: string
    alt_text: string | null
    is_primary: boolean
    sort_order: number
  }>
  product_variants: Array<{
    id: string
    size: string
    color: string
    color_code: string | null
    price_adjustment: number
    stock_quantity: number
    sku: string | null
  }>
  categories: {
    name: string
    slug: string
  } | null
}

export default function ProductDetailPage() {
  const params = useParams()
  const { user } = useAuth()
  const { addToCart } = useCart()
  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedVariant, setSelectedVariant] = useState<string>('')
  const [selectedImage, setSelectedImage] = useState<string>('')
  const [quantity, setQuantity] = useState(1)
  const [isWishlisted, setIsWishlisted] = useState(false)

  useEffect(() => {
    if (params.slug) {
      loadProduct(params.slug as string)
    }
  }, [params.slug])

  const loadProduct = async (slug: string) => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false)
      return
    }

    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          id,
          name,
          slug,
          description,
          base_price,
          featured,
          product_images (
            id,
            url,
            alt_text,
            is_primary,
            sort_order
          ),
          product_variants (
            id,
            size,
            color,
            color_code,
            price_adjustment,
            stock_quantity,
            sku
          ),
          categories (
            name,
            slug
          )
        `)
        .eq('slug', slug)
        .eq('is_active', true)
        .single()

      if (error) {
        console.error('Error loading product:', error)
        return
      }

      const productData = data as Product
      setProduct(productData)
      
      // Set default selected variant and image
      if (productData.product_variants.length > 0) {
        setSelectedVariant(productData.product_variants[0].id)
      }
      
      const primaryImage = productData.product_images.find(img => img.is_primary) || productData.product_images[0]
      if (primaryImage) {
        setSelectedImage(primaryImage.url)
      }

      // Check if wishlisted
      if (user) {
        checkWishlistStatus(productData.id)
      }
    } catch (error) {
      console.error('Error loading product:', error)
    } finally {
      setLoading(false)
    }
  }

  const checkWishlistStatus = async (productId: string) => {
    if (!user || !isSupabaseConfigured || !supabase) return

    try {
      const { data } = await supabase
        .from('wishlist_items')
        .select('id')
        .eq('user_id', user.id)
        .eq('product_id', productId)
        .single()

      setIsWishlisted(!!data)
    } catch (error) {
      // Item not in wishlist
    }
  }

  const handleAddToCart = async () => {
    if (!user) {
      toast.error('Please sign in to add items to cart')
      return
    }

    if (!selectedVariant) {
      toast.error('Please select a variant')
      return
    }

    try {
      await addToCart(product!.id, selectedVariant, quantity)
      toast.success('Added to cart successfully!')
    } catch (error) {
      toast.error('Failed to add to cart')
    }
  }

  const toggleWishlist = async () => {
    if (!user || !product) {
      toast.error('Please sign in to manage wishlist')
      return
    }

    try {
      if (!supabase) return
      
      if (isWishlisted) {
        await supabase
          .from('wishlist_items')
          .delete()
          .eq('user_id', user.id)
          .eq('product_id', product.id)
        setIsWishlisted(false)
        toast.success('Removed from wishlist')
      } else {
        await supabase
          .from('wishlist_items')
          .insert({
            user_id: user.id,
            product_id: product.id,
          } as any)
        setIsWishlisted(true)
        toast.success('Added to wishlist')
      }
    } catch (error) {
      toast.error('Failed to update wishlist')
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <div className="aspect-square bg-gray-200 rounded-lg animate-pulse"></div>
            <div className="grid grid-cols-4 gap-2">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="aspect-square bg-gray-200 rounded animate-pulse"></div>
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <div className="h-8 bg-gray-200 rounded animate-pulse"></div>
            <div className="h-4 bg-gray-200 rounded animate-pulse w-2/3"></div>
            <div className="h-6 bg-gray-200 rounded animate-pulse w-1/3"></div>
          </div>
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-2xl font-bold mb-4">Product Not Found</h1>
        <p className="text-gray-600">The product you're looking for doesn't exist.</p>
      </div>
    )
  }

  const selectedVariantData = product.product_variants.find(v => v.id === selectedVariant)
  const finalPrice = product.base_price + (selectedVariantData?.price_adjustment || 0)
  const inStock = selectedVariantData?.stock_quantity || 0 > 0

  const uniqueSizes = Array.from(new Set(product.product_variants.map(v => v.size)))
  const uniqueColors = Array.from(new Set(product.product_variants.map(v => v.color)))

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Product Images */}
        <div className="space-y-4">
          <div className="aspect-square overflow-hidden rounded-lg bg-gray-100">
            <Image
              src={selectedImage || product.product_images[0]?.url || '/placeholder.jpg'}
              alt={product.name}
              width={600}
              height={600}
              className="w-full h-full object-cover"
            />
          </div>
          
          {product.product_images.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {product.product_images.map((image) => (
                <button
                  key={image.id}
                  onClick={() => setSelectedImage(image.url)}
                  className={`aspect-square overflow-hidden rounded border-2 ${
                    selectedImage === image.url ? 'border-blue-600' : 'border-gray-200'
                  }`}
                >
                  <Image
                    src={image.url}
                    alt={image.alt_text || product.name}
                    width={150}
                    height={150}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Details */}
        <div className="space-y-6">
          <div>
            {product.categories && (
              <Badge variant="outline" className="mb-2">
                {product.categories.name}
              </Badge>
            )}
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{product.name}</h1>
            <div className="flex items-center space-x-2 mb-4">
              <div className="flex text-yellow-400">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-current" />
                ))}
              </div>
              <span className="text-sm text-gray-600">(4.8) • 124 reviews</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">${finalPrice.toFixed(2)}</p>
          </div>

          {product.description && (
            <div>
              <h3 className="font-semibold mb-2">Description</h3>
              <p className="text-gray-600">{product.description}</p>
            </div>
          )}

          {/* Size Selection */}
          {uniqueSizes.length > 0 && (
            <div>
              <h3 className="font-semibold mb-3">Size</h3>
              <div className="flex flex-wrap gap-2">
                {uniqueSizes.map((size) => {
                  const sizeVariants = product.product_variants.filter(v => v.size === size)
                  const hasStock = sizeVariants.some(v => v.stock_quantity > 0)
                  
                  return (
                    <Button
                      key={size}
                      variant={selectedVariantData?.size === size ? "default" : "outline"}
                      size="sm"
                      disabled={!hasStock}
                      onClick={() => {
                        const variant = sizeVariants.find(v => v.stock_quantity > 0)
                        if (variant) setSelectedVariant(variant.id)
                      }}
                    >
                      {size}
                    </Button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Color Selection */}
          {uniqueColors.length > 0 && (
            <div>
              <h3 className="font-semibold mb-3">Color</h3>
              <div className="flex flex-wrap gap-2">
                {uniqueColors.map((color) => {
                  const colorVariants = product.product_variants.filter(v => v.color === color)
                  const hasStock = colorVariants.some(v => v.stock_quantity > 0)
                  const colorCode = colorVariants[0]?.color_code
                  
                  return (
                    <Button
                      key={color}
                      variant={selectedVariantData?.color === color ? "default" : "outline"}
                      size="sm"
                      disabled={!hasStock}
                      onClick={() => {
                        const variant = colorVariants.find(v => 
                          selectedVariantData?.size ? v.size === selectedVariantData.size : v.stock_quantity > 0
                        ) || colorVariants.find(v => v.stock_quantity > 0)
                        if (variant) setSelectedVariant(variant.id)
                      }}
                      className="flex items-center space-x-2"
                    >
                      {colorCode && (
                        <div
                          className="w-4 h-4 rounded-full border border-gray-300"
                          style={{ backgroundColor: colorCode }}
                        />
                      )}
                      <span>{color}</span>
                    </Button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Quantity */}
          <div>
            <h3 className="font-semibold mb-3">Quantity</h3>
            <div className="flex items-center space-x-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                disabled={quantity <= 1}
              >
                <Minus className="h-4 w-4" />
              </Button>
              <span className="font-semibold text-lg w-8 text-center">{quantity}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setQuantity(quantity + 1)}
                disabled={quantity >= (selectedVariantData?.stock_quantity || 0)}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {selectedVariantData && (
              <p className="text-sm text-gray-600 mt-1">
                {selectedVariantData.stock_quantity} items in stock
              </p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            <Button
              onClick={handleAddToCart}
              disabled={!inStock || !selectedVariant}
              className="w-full"
              size="lg"
            >
              <ShoppingCart className="h-4 w-4 mr-2" />
              {inStock ? 'Add to Cart' : 'Out of Stock'}
            </Button>
            
            {user && (
              <Button
                variant="outline"
                onClick={toggleWishlist}
                className="w-full"
                size="lg"
              >
                <Heart className={`h-4 w-4 mr-2 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
                {isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
              </Button>
            )}
          </div>

          <Separator />

          {/* Features */}
          <div className="space-y-3">
            <div className="flex items-center space-x-3 text-sm">
              <Truck className="h-5 w-5 text-green-600" />
              <span>Free shipping on orders over $100</span>
            </div>
            <div className="flex items-center space-x-3 text-sm">
              <RefreshCw className="h-5 w-5 text-blue-600" />
              <span>30-day return policy</span>
            </div>
            <div className="flex items-center space-x-3 text-sm">
              <Shield className="h-5 w-5 text-purple-600" />
              <span>2-year warranty included</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}