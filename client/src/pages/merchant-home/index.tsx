import { useState, useEffect } from 'react';
import { View, Text, Image } from '@tarojs/components';
import Taro, { useRouter } from '@tarojs/taro';
import { getMerchantHome } from '../../services/api';
import ProductCard from '../../components/ProductCard';
import { previewImage } from '../../utils/wx';
import type { Merchant, Product } from '../../types';
import './index.scss';

export default function MerchantHome() {
  const router = useRouter();
  const id = router.params.id || '';
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    getMerchantHome(id)
      .then((res) => {
        setMerchant(res.merchant);
        setProducts(res.products || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  const goReviews = () => {
    if (!merchant) return;
    Taro.navigateTo({
      url: `/pages/reviews/index?merchantId=${merchant._id}&name=${encodeURIComponent(
        merchant.name,
      )}&rating=${merchant.rating || 0}&ratingCount=${merchant.ratingCount || 0}`,
    });
  };

  if (loading) {
    return (
      <View className="loading">
        <Text>加载中...</Text>
      </View>
    );
  }
  if (!merchant) {
    return (
      <View className="loading">
        <Text>商家不存在</Text>
      </View>
    );
  }

  return (
    <View className="page-merchant-home">
      <View className="mh-hero">
        <Text className="mh-hero__name">✓ {merchant.name}</Text>
        <View className="mh-hero__row">
          {merchant.region ? <Text className="mh-hero__region">{merchant.region}</Text> : null}
          {merchant.category ? <Text className="mh-hero__cat">{merchant.category}</Text> : null}
        </View>
        {merchant.ratingCount ? (
          <View className="mh-hero__rating" onClick={goReviews}>
            <Text className="mh-hero__stars">
              {'★★★★★'.slice(0, Math.round(merchant.rating || 0))}
            </Text>
            <Text className="mh-hero__score">{(merchant.rating || 0).toFixed(1)}</Text>
            <Text className="mh-hero__count">{merchant.ratingCount} 条评价 ›</Text>
          </View>
        ) : null}
      </View>

      <View className="card">
        <Text className="block-title">资质认证</Text>
        {merchant.licenseUrl || merchant.foodLicenseUrl ? (
          <View className="cert-list">
            {merchant.licenseUrl ? (
              <View className="cert-item" onClick={() => previewImage([merchant.licenseUrl!])}>
                <Text className="cert-item__icon">📄</Text>
                <Text className="cert-item__label">营业执照</Text>
                <Text className="cert-item__tag">已认证</Text>
              </View>
            ) : null}
            {merchant.foodLicenseUrl ? (
              <View
                className="cert-item"
                onClick={() => previewImage([merchant.foodLicenseUrl!])}
              >
                <Text className="cert-item__icon">🛡️</Text>
                <Text className="cert-item__label">食品经营许可证</Text>
                <Text className="cert-item__tag">已认证</Text>
              </View>
            ) : null}
          </View>
        ) : (
          <Text className="cert-empty">平台已审核商家资质,请放心购买</Text>
        )}
      </View>

      {merchant.photos && merchant.photos.length > 0 ? (
        <View className="card">
          <Text className="block-title">生产环境</Text>
          <View className="photo-row">
            {merchant.photos.map((p, i) => (
              <Image
                key={i}
                className="photo"
                src={p}
                mode="aspectFill"
                onClick={() => previewImage(merchant.photos!, p)}
              />
            ))}
          </View>
        </View>
      ) : null}

      {merchant.intro ? (
        <View className="card">
          <Text className="block-title">商家故事</Text>
          <Text className="body-text">{merchant.intro}</Text>
        </View>
      ) : null}

      <View className="card">
        <Text className="block-title">全部商品({products.length})</Text>
      </View>
      {products.length === 0 ? (
        <View className="empty">
          <Text>暂无在售商品</Text>
        </View>
      ) : (
        <View className="product-grid">
          {products.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </View>
      )}
    </View>
  );
}
