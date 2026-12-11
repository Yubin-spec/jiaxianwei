import { useState } from 'react';
import { View, Text, Input } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { getProducts } from '../../services/api';
import ProductCard from '../../components/ProductCard';
import type { Product } from '../../types';
import './index.scss';

export default function Search() {
  const [keyword, setKeyword] = useState('');
  const [list, setList] = useState<Product[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const doSearch = (kw?: string) => {
    const k = (kw ?? keyword).trim();
    if (!k) {
      Taro.showToast({ title: '请输入关键词', icon: 'none' });
      return;
    }
    setLoading(true);
    getProducts(k)
      .then((p) => {
        setList(p.list || []);
        setSearched(true);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  return (
    <View className="page-search">
      <View className="search-bar">
        <Input
          className="search-bar__input"
          value={keyword}
          placeholder="搜地名或美食,如「平凉」「羊肉泡馍」"
          focus
          confirmType="search"
          onInput={(e) => setKeyword(e.detail.value)}
          onConfirm={(e) => doSearch(e.detail.value)}
        />
        <Text className="search-bar__btn" onClick={() => doSearch()}>
          搜索
        </Text>
      </View>

      {loading ? (
        <View className="empty">
          <Text>搜索中...</Text>
        </View>
      ) : searched && list.length === 0 ? (
        <View className="empty">
          <Text className="empty__icon">🍜</Text>
          <Text className="empty__text">没找到相关美食</Text>
          <Text className="empty__hint">换个关键词试试,比如地名或食材</Text>
        </View>
      ) : list.length > 0 ? (
        <View className="result">
          <Text className="result__count">共 {list.length} 个结果</Text>
          <View className="product-grid">
            {list.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </View>
        </View>
      ) : (
        <View className="empty">
          <Text className="empty__icon">🔍</Text>
          <Text className="empty__text">输入关键词,找到家乡的味道</Text>
        </View>
      )}
    </View>
  );
}
