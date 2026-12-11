import Taro from '@tarojs/taro';
import type { Product } from '../types';

export interface CartItem {
  productId: string;
  merchantId?: string;
  name: string;
  subtitle?: string;
  price: number; // 分
  freight: number; // 分
  shippingType: 'cold' | 'normal';
  image?: string;
  qty: number;
  checked: boolean;
}

const KEY = 'cart';

export const getCart = (): CartItem[] => Taro.getStorageSync(KEY) || [];

export const saveCart = (items: CartItem[]) => Taro.setStorageSync(KEY, items);

// 加入购物车(已存在则累加数量)
export const addToCart = (p: Product, qty = 1) => {
  const cart = getCart();
  const idx = cart.findIndex((c) => c.productId === p._id);
  if (idx >= 0) {
    cart[idx].qty += qty;
  } else {
    cart.push({
      productId: p._id,
      merchantId: typeof p.merchantId === 'object' ? p.merchantId._id : p.merchantId,
      name: p.name,
      subtitle: p.subtitle,
      price: p.price,
      freight: p.freight,
      shippingType: p.shippingType,
      image: p.images?.[0],
      qty,
      checked: true,
    });
  }
  saveCart(cart);
};

// 购物车总件数(用于角标)
export const getCartCount = (): number => getCart().reduce((s, c) => s + c.qty, 0);
