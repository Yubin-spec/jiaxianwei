import { useState, useEffect } from 'react';
import { View, Text, ScrollView } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { getRegions, getProducts } from '../../services/api';
import ProductCard from '../../components/ProductCard';
import type { Product, Province } from '../../types';
import './index.scss';

interface Hometown {
  regionId: string;
  city: string;
  province: string;
  emoji?: string;
}

export default function Index() {
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [hotProducts, setHotProducts] = useState<Product[]>([]);
  const [hometown, setHometown] = useState<Hometown | null>(null);

  useEffect(() => {
    getRegions()
      .then((p) => setProvinces(p || []))
      .catch(() => {});
    getProducts()
      .then((p) => setHotProducts((p.list || []).slice(0, 6)))
      .catch(() => {});
    const h = Taro.getStorageSync('hometown');
    if (h) setHometown(h);
  }, []);

  const onSearch = () => {
    Taro.navigateTo({ url: '/pages/search/index' });
  };

  const goCities = () => {
    Taro.navigateTo({ url: '/pages/cities/index' });
  };

  const goProvince = (province: string) => {
    Taro.navigateTo({
      url: `/pages/cities/index?province=${encodeURIComponent(province)}`,
    });
  };

  const goRegion = (r: { _id: string; city: string; province: string; emoji?: string }) => {
    const h: Hometown = { regionId: r._id, city: r.city, province: r.province, emoji: r.emoji };
    Taro.setStorageSync('hometown', h);
    setHometown(h);
    Taro.navigateTo({ url: `/pages/region/index?id=${r._id}` });
  };

  return (
    <View className="page-home">
      {/* ① 情感横幅 + 定位 */}
      <View className="hero">
        <View className="hero__location">
          <Text className="hero__loc-icon">📍</Text>
          <Text className="hero__loc-text">
            {hometown ? `我的家乡 · ${hometown.city}` : '定位你的家乡,找到熟悉的味道'}
          </Text>
        </View>
        <Text className="hero__title">想家了,就吃一口家乡味</Text>
        <Text className="hero__subtitle">各地认证美食,冷链直送到你身边</Text>
      </View>

      {/* ② 搜索框 */}
      <View className="search" onClick={onSearch}>
        <Text className="search__icon">🔍</Text>
        <Text className="search__placeholder">搜地名或美食,如「平凉」「羊肉泡馍」</Text>
      </View>

      {/* ③ 我的家乡快捷卡 */}
      {hometown ? (
        <View
          className="hometown"
          onClick={() => Taro.navigateTo({ url: `/pages/region/index?id=${hometown.regionId}` })}
        >
          <Text className="hometown__emoji">{hometown.emoji || '🏠'}</Text>
          <View className="hometown__body">
            <Text className="hometown__label">我的家乡</Text>
            <Text className="hometown__name">
              {hometown.province} · {hometown.city}
            </Text>
          </View>
          <Text className="hometown__arrow">→</Text>
        </View>
      ) : null}

      {/* ④ 省市名录 */}
      <View className="directory">
        <View className="directory__head">
          <Text className="section-title">找家乡味 · 按地区</Text>
          <Text className="directory__more" onClick={goCities}>
            全部 A-Z ›
          </Text>
        </View>
        <View className="province-grid">
          {provinces.map((p) => (
            <View
              key={p.province}
              className="province-card"
              onClick={() => goProvince(p.province)}
            >
              <Text className="province-card__emoji">{p.emoji || '🍲'}</Text>
              <Text className="province-card__name">{p.province}</Text>
              <Text className="province-card__count">{p.cities.length} 个城市</Text>
            </View>
          ))}
        </View>
      </View>

      {/* ⑤ 热卖家乡味 */}
      {hotProducts.length > 0 && (
        <View className="hot">
          <Text className="section-title">热卖家乡味</Text>
          <ScrollView scrollX className="hot-scroll" enableFlex>
            {hotProducts.map((p) => (
              <View key={p._id} className="hot-item">
                <ProductCard product={p} />
              </View>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}
