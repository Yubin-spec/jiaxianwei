import { View, Text, Image } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { fen2yuan, getFoodEmoji } from '../../utils/format';
import type { Product } from '../../types';
import './index.scss';

export default function ProductCard({ product }: { product: Product }) {
  const merchant = typeof product.merchantId === 'object' ? product.merchantId : null;
  const cover = product.images?.[0];

  return (
    <View
      className="product-card"
      onClick={() => Taro.navigateTo({ url: `/pages/product/index?id=${product._id}` })}
    >
      {cover ? (
        <Image className="product-card__cover" src={cover} mode="aspectFill" lazyLoad />
      ) : (
        <View className="product-card__cover product-card__cover--placeholder">
          <Text className="product-card__emoji">{getFoodEmoji(product.name)}</Text>
        </View>
      )}
      <View className="product-card__info">
        <Text className="product-card__name">{product.name}</Text>
        {product.subtitle ? (
          <Text className="product-card__subtitle">{product.subtitle}</Text>
        ) : null}
        <View className="product-card__tags">
          {product.shippingType === 'cold' ? <Text className="tag tag--cold">冷链</Text> : null}
          <Text className="tag tag--cert">官方认证</Text>
          {merchant?.region ? <Text className="tag">{merchant.region}</Text> : null}
        </View>
        <View className="product-card__bottom">
          <Text className="product-card__price">¥{fen2yuan(product.price)}</Text>
          <Text className="product-card__sales">已售 {product.sales}</Text>
        </View>
      </View>
    </View>
  );
}
