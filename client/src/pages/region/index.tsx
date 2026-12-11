import { useState, useEffect } from 'react';
import { View, Text } from '@tarojs/components';
import Taro, { useRouter } from '@tarojs/taro';
import { getRegionProducts } from '../../services/api';
import ProductCard from '../../components/ProductCard';
import type { Region, Product } from '../../types';
import './index.scss';

export default function RegionPage() {
  const router = useRouter();
  const id = router.params.id || '';
  const [region, setRegion] = useState<Region | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    getRegionProducts(id)
      .then((res) => {
        setRegion(res.region);
        setProducts(res.products || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  const setHome = () => {
    if (!region) return;
    Taro.setStorageSync('hometown', {
      regionId: region._id,
      city: region.city,
      province: region.province,
      emoji: region.emoji,
    });
    Taro.showToast({ title: '已设为我的家乡', icon: 'success' });
  };

  return (
    <View className="page-region">
      <View className="region-hero">
        <Text className="region-hero__emoji">{region?.emoji || '🍲'}</Text>
        <Text className="region-hero__name">
          {region?.province} · {region?.city}
        </Text>
        <View className="region-hero__set" onClick={setHome}>
          设为我的家乡
        </View>
      </View>

      {loading ? (
        <View className="empty">
          <Text>加载中...</Text>
        </View>
      ) : products.length === 0 ? (
        <View className="empty">
          <Text className="empty__icon">🍜</Text>
          <Text className="empty__text">这个地区的味道还在路上</Text>
          <Text className="empty__hint">我们正在招募当地认证商家,敬请期待</Text>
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
