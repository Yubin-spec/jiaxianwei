import { useState, useEffect } from 'react';
import { View, Text, Swiper, SwiperItem, Image } from '@tarojs/components';
import Taro, { useRouter } from '@tarojs/taro';
import { getProduct } from '../../services/api';
import { fen2yuan, SHIPPING_TYPE_TEXT } from '../../utils/format';
import { previewImage } from '../../utils/wx';
import { addToCart } from '../../utils/cart';
import type { Product } from '../../types';
import './index.scss';

export default function ProductDetail() {
  const router = useRouter();
  const id = router.params.id || '';
  const [product, setProduct] = useState<Product | null>(null);

  useEffect(() => {
    if (!id) return;
    getProduct(id)
      .then(setProduct)
      .catch(() => {});
  }, [id]);

  if (!product) {
    return (
      <View className="loading">
        <Text>加载中...</Text>
      </View>
    );
  }

  const merchant = typeof product.merchantId === 'object' ? product.merchantId : null;
  const images = product.images || [];

  const buy = () => {
    Taro.navigateTo({ url: `/pages/checkout/index?productId=${product._id}&qty=1` });
  };

  const addCart = () => {
    addToCart(product);
    Taro.showToast({ title: '已加入购物车', icon: 'success' });
  };

  return (
    <View className="page-product">
      <Swiper className="gallery" indicatorDots circular>
        {images.length > 0 ? (
          images.map((img, i) => (
            <SwiperItem key={i}>
              <Image
                className="gallery__img"
                src={img}
                mode="aspectFill"
                onClick={() => previewImage(images, img)}
              />
            </SwiperItem>
          ))
        ) : (
          <SwiperItem>
            <View className="gallery__img gallery__img--empty" />
          </SwiperItem>
        )}
      </Swiper>

      <View className="card">
        <View className="price-row">
          <Text className="price">¥{fen2yuan(product.price)}</Text>
          {product.originalPrice ? (
            <Text className="price--original">¥{fen2yuan(product.originalPrice)}</Text>
          ) : null}
          <Text className="sales">已售 {product.sales}</Text>
        </View>
        <Text className="name">{product.name}</Text>
        {product.subtitle ? <Text className="subtitle">{product.subtitle}</Text> : null}
        <View className="tags">
          <Text className="tag tag--cert">官方认证</Text>
          <Text className={`tag ${product.shippingType === 'cold' ? 'tag--cold' : ''}`}>
            {SHIPPING_TYPE_TEXT[product.shippingType]}
          </Text>
          {merchant?.region ? <Text className="tag">{merchant.region}</Text> : null}
        </View>
        <View className="freight">运费 ¥{fen2yuan(product.freight)}</View>
      </View>

      {merchant ? (
        <View className="card">
          <Text className="block-title">商家</Text>
          <View className="merchant-row">
            <Text className="merchant-name">✓ {merchant.name}</Text>
            {merchant.region ? <Text className="merchant-region">{merchant.region}</Text> : null}
          </View>
          {merchant.ratingCount ? (
            <View
              className="merchant-rating"
              onClick={() =>
                Taro.navigateTo({
                  url: `/pages/reviews/index?merchantId=${merchant._id}&name=${encodeURIComponent(
                    merchant.name,
                  )}&rating=${merchant.rating || 0}&ratingCount=${merchant.ratingCount || 0}`,
                })
              }
            >
              <Text className="merchant-rating__stars">
                {'★★★★★'.slice(0, Math.round(merchant.rating || 0))}
              </Text>
              <Text className="merchant-rating__score">{(merchant.rating || 0).toFixed(1)}</Text>
              <Text className="merchant-rating__count">{merchant.ratingCount} 条评价 ›</Text>
            </View>
          ) : null}
          {merchant.intro ? <Text className="merchant-intro">{merchant.intro}</Text> : null}
          <View
            className="merchant-enter"
            onClick={() =>
              Taro.navigateTo({ url: `/pages/merchant-home/index?id=${merchant._id}` })
            }
          >
            进入商家主页 · 查看资质与全部商品 ›
          </View>
        </View>
      ) : null}

      {product.cookGuide ? (
        <View className="card">
          <Text className="block-title">还原说明 · 怎么吃</Text>
          <Text className="body-text">{product.cookGuide}</Text>
        </View>
      ) : null}

      {product.traceInfo ? (
        <View className="card">
          <Text className="block-title">溯源信息</Text>
          <Text className="body-text">{product.traceInfo}</Text>
          {product.qcReportUrl ? (
            <Image
              className="qc-img"
              src={product.qcReportUrl}
              mode="widthFix"
              onClick={() => previewImage([product.qcReportUrl!])}
            />
          ) : null}
        </View>
      ) : null}

      {product.description ? (
        <View className="card">
          <Text className="block-title">商品介绍</Text>
          <Text className="body-text">{product.description}</Text>
        </View>
      ) : null}

      <View className="bottom-bar">
        <View className="bottom-bar__price">
          <Text className="bottom-bar__label">合计</Text>
          <Text className="bottom-bar__amount">¥{fen2yuan(product.price + product.freight)}</Text>
        </View>
        <View className="btn-outline bottom-bar__cart" onClick={addCart}>
          加入购物车
        </View>
        <View className="btn-primary bottom-bar__btn" onClick={buy}>
          立即购买
        </View>
      </View>
    </View>
  );
}
