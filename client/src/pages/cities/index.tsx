import { useState, useEffect, useMemo } from 'react';
import { View, Text, ScrollView } from '@tarojs/components';
import Taro, { useRouter } from '@tarojs/taro';
import { getRegions } from '../../services/api';
import type { CityBrief } from '../../types';
import './index.scss';

interface CityItem extends CityBrief {
  province: string;
}

export default function Cities() {
  const router = useRouter();
  const provinceParam = router.params.province ? decodeURIComponent(router.params.province) : '';
  const [cities, setCities] = useState<CityItem[]>([]);

  useEffect(() => {
    getRegions()
      .then((provinces) => {
        const list: CityItem[] = [];
        for (const p of provinces || []) {
          if (provinceParam && p.province !== provinceParam) continue;
          for (const c of p.cities) {
            list.push({ ...c, province: p.province });
          }
        }
        list.sort((a, b) => a.city.localeCompare(b.city, 'zh-Hans-CN'));
        setCities(list);
      })
      .catch(() => {});
  }, [provinceParam]);

  const groups = useMemo(() => {
    const map = new Map<string, CityItem[]>();
    for (const c of cities) {
      const l = c.letter || '#';
      if (!map.has(l)) map.set(l, []);
      map.get(l)!.push(c);
    }
    return Array.from(map.entries())
      .map(([letter, items]) => ({ letter, items }))
      .sort((a, b) => a.letter.localeCompare(b.letter));
  }, [cities]);

  const goRegion = (c: CityItem) => {
    Taro.setStorageSync('hometown', {
      regionId: c._id,
      city: c.city,
      province: c.province,
      emoji: c.emoji,
    });
    Taro.navigateTo({ url: `/pages/region/index?id=${c._id}` });
  };

  return (
    <View className="page-cities">
      <View className="cities-head">
        <Text className="cities-head__title">
          {provinceParam ? `${provinceParam} · 城市名录` : '全国城市名录'}
        </Text>
        <Text className="cities-head__hint">按首字母查找,点击城市看家乡美食</Text>
      </View>
      <ScrollView scrollY className="cities-body">
        {groups.map((g) => (
          <View key={g.letter} className="city-group">
            <Text className="city-group__letter">{g.letter}</Text>
            <View className="city-group__list">
              {g.items.map((c) => (
                <View key={c._id} className="city-item" onClick={() => goRegion(c)}>
                  <Text className="city-item__emoji">{c.emoji || '🍲'}</Text>
                  <Text className="city-item__name">{c.city}</Text>
                  <Text className="city-item__province">{c.province}</Text>
                  <Text className="city-item__arrow">›</Text>
                </View>
              ))}
            </View>
          </View>
        ))}
        {cities.length === 0 ? (
          <View className="cities-empty">
            <Text>这个地区的城市正在收录中</Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
