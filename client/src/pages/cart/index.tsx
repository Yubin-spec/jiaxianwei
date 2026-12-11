import { useState } from 'react';
import { View, Text, Image } from '@tarojs/components';
import Taro, { useDidShow } from '@tarojs/taro';
import { getCart, saveCart, type CartItem } from '../../utils/cart';
import { fen2yuan, getFoodEmoji } from '../../utils/format';
import './index.scss';

export default function Cart() {
  const [items, setItems] = useState<CartItem[]>([]);

  useDidShow(() => {
    setItems(getCart());
  });

  const checkedItems = items.filter((i) => i.checked);
  const totalAmount = checkedItems.reduce((s, i) => s + i.price * i.qty, 0);
  const totalFreight = checkedItems.reduce((s, i) => s + i.freight * i.qty, 0);
  const allChecked = items.length > 0 && checkedItems.length === items.length;

  const toggle = (id: string) => {
    const next = items.map((i) => (i.productId === id ? { ...i, checked: !i.checked } : i));
    setItems(next);
    saveCart(next);
  };

  const toggleAll = () => {
    const next = items.map((i) => ({ ...i, checked: !allChecked }));
    setItems(next);
    saveCart(next);
  };

  const changeQty = (id: string, delta: number) => {
    const next = items.map((i) =>
      i.productId === id ? { ...i, qty: Math.max(1, i.qty + delta) } : i,
    );
    setItems(next);
    saveCart(next);
  };

  const remove = (id: string) => {
    const next = items.filter((i) => i.productId !== id);
    setItems(next);
    saveCart(next);
  };

  const checkout = () => {
    if (checkedItems.length === 0) {
      Taro.showToast({ title: '请先勾选商品', icon: 'none' });
      return;
    }
    Taro.setStorageSync('checkoutItems', checkedItems);
    Taro.navigateTo({ url: '/pages/checkout/index' });
  };

  if (items.length === 0) {
    return (
      <View className="page-cart">
        <View className="empty">
          <Text className="empty__icon">🛒</Text>
          <Text className="empty__text">购物车还是空的</Text>
          <Text className="empty__hint">去首页挑点家乡味吧</Text>
          <View className="btn-primary empty__btn" onClick={() => Taro.switchTab({ url: '/pages/index/index' })}>
            去逛逛
          </View>
        </View>
      </View>
    );
  }

  return (
    <View className="page-cart">
      <View className="cart-list">
        {items.map((i) => (
          <View key={i.productId} className="cart-item">
            <View className="cart-item__check" onClick={() => toggle(i.productId)}>
              <Text>{i.checked ? '✅' : '⬜'}</Text>
            </View>
            {i.image ? (
              <Image className="cart-item__img" src={i.image} mode="aspectFill" />
            ) : (
              <View className="cart-item__img cart-item__img--empty">
                <Text className="cart-item__emoji">{getFoodEmoji(i.name)}</Text>
              </View>
            )}
            <View className="cart-item__info">
              <Text className="cart-item__name">{i.name}</Text>
              <Text className="cart-item__price">¥{fen2yuan(i.price)}</Text>
              <View className="cart-item__qty">
                <View className="qty-btn" onClick={() => changeQty(i.productId, -1)}>
                  −
                </View>
                <Text className="qty-num">{i.qty}</Text>
                <View className="qty-btn" onClick={() => changeQty(i.productId, 1)}>
                  +
                </View>
              </View>
            </View>
            <View className="cart-item__remove" onClick={() => remove(i.productId)}>
              <Text>删除</Text>
            </View>
          </View>
        ))}
      </View>

      <View className="cart-bar">
        <View className="cart-bar__all" onClick={toggleAll}>
          <Text>{allChecked ? '✅' : '⬜'}</Text>
          <Text>全选</Text>
        </View>
        <View className="cart-bar__total">
          <Text className="cart-bar__amount">合计 ¥{fen2yuan(totalAmount + totalFreight)}</Text>
          <Text className="cart-bar__freight">含运费 ¥{fen2yuan(totalFreight)}</Text>
        </View>
        <View className="btn-primary cart-bar__btn" onClick={checkout}>
          结算({checkedItems.length})
        </View>
      </View>
    </View>
  );
}
