'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { Database } from '@/lib/database.types'

type CartItem = {
  id: string
  product_id: string
  variant_id: string
  quantity: number
  product: {
    name: string
    slug: string
    base_price: number
    product_images: Array<{ url: string; alt_text: string | null }>
  }
  variant: {
    size: string
    color: string
    color_code: string | null
    price_adjustment: number
    stock_quantity: number
  }
}

interface CartContextType {
  items: CartItem[]
  loading: boolean
  addToCart: (productId: string, variantId: string, quantity: number) => Promise<void>
  updateQuantity: (itemId: string, quantity: number) => Promise<void>
  removeFromCart: (itemId: string) => Promise<void>
  clearCart: () => Promise<void>
  getTotalPrice: () => number
  getTotalItems: () => number
}

const CartContext = createContext<CartContextType | undefined>(undefined)

export function useCart() {
  const context = useContext(CartContext)
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const [items, setItems] = useState<CartItem[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (user && isSupabaseConfigured && supabase) {
      loadCart()
    } else {
      if (user && (!isSupabaseConfigured || !supabase)) {
        console.warn('Supabase is not configured. Cart features will be disabled.')
      }
      setItems([])
    }
  }, [user])

  const loadCart = async () => {
    if (!user || !isSupabaseConfigured || !supabase) return

    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('cart_items')
        .select(`
          id,
          product_id,
          variant_id,
          quantity,
          products:product_id (
            name,
            slug,
            base_price,
            product_images (
              url,
              alt_text
            )
          ),
          product_variants:variant_id (
            size,
            color,
            color_code,
            price_adjustment,
            stock_quantity
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error loading cart:', error)
        return
      }

      const formattedItems: CartItem[] = data.map((item: any) => ({
        id: item.id,
        product_id: item.product_id,
        variant_id: item.variant_id,
        quantity: item.quantity,
        product: item.products,
        variant: item.product_variants,
      }))

      setItems(formattedItems)
    } catch (error) {
      console.error('Error loading cart:', error)
    } finally {
      setLoading(false)
    }
  }

  const addToCart = async (productId: string, variantId: string, quantity: number) => {
    if (!user || !isSupabaseConfigured || !supabase) return

    try {
      // Check if item already exists in cart
      const { data: existingItem } = await supabase
        .from('cart_items')
        .select('id, quantity')
        .eq('user_id', user.id)
        .eq('variant_id', variantId)
        .single()

      if (existingItem) {
        // Update existing item
        await (supabase as any)
          .from('cart_items')
          .update({ quantity: (existingItem as any).quantity + quantity })
          .eq('id', (existingItem as any).id)
      } else {
        // Add new item
        await (supabase as any)
          .from('cart_items')
          .insert({
            user_id: user.id,
            product_id: productId,
            variant_id: variantId,
            quantity,
          })
      }

      // Reload cart
      await loadCart()
    } catch (error) {
      console.error('Error adding to cart:', error)
    }
  }

  const updateQuantity = async (itemId: string, quantity: number) => {
    if (!user || !isSupabaseConfigured || !supabase || quantity < 1) return

    try {
      await (supabase as any)
        .from('cart_items')
        .update({ quantity })
        .eq('id', itemId)

      // Reload cart
      await loadCart()
    } catch (error) {
      console.error('Error updating cart quantity:', error)
    }
  }

  const removeFromCart = async (itemId: string) => {
    if (!user || !isSupabaseConfigured || !supabase) return

    try {
      await supabase
        .from('cart_items')
        .delete()
        .eq('id', itemId)

      // Reload cart
      await loadCart()
    } catch (error) {
      console.error('Error removing from cart:', error)
    }
  }

  const clearCart = async () => {
    if (!user || !isSupabaseConfigured || !supabase) return

    try {
      await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', user.id)

      setItems([])
    } catch (error) {
      console.error('Error clearing cart:', error)
    }
  }

  const getTotalPrice = () => {
    return items.reduce((total, item) => {
      const itemPrice = item.product.base_price + item.variant.price_adjustment
      return total + (itemPrice * item.quantity)
    }, 0)
  }

  const getTotalItems = () => {
    return items.reduce((total, item) => total + item.quantity, 0)
  }

  const value = {
    items,
    loading,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    getTotalPrice,
    getTotalItems,
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}