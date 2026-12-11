import { useState, useEffect } from 'react';
import { View, Text, Textarea, Image } from '@tarojs/components';
import Taro, { useRouter } from '@tarojs/taro';
import { getOrder, submitReview, uploadImage } from '../../services/api';
import type { Order } from '../../types';
import './index.scss';

export default function ReviewWrite() {
  const router = useRouter();
  const orderId = router.params.orderId || '';
  const [order, setOrder] = useState<Order | null>(null);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [contents, setContents] = useState<Record<string, string>>({});
  const [anonymous, setAnonymous] = useState(false);
  const [images, setImages] = useState<Record<string, string[]>>({});

  const addImages = (productId: string) => {
    const left = 6 - (images[productId]?.length || 0);
    if (left <= 0) return;
    Taro.chooseImage({
      count: left,
      sizeType: ['compressed'],
      success: async (res) => {
        const urls: string[] = [];
        for (const p of res.tempFilePaths) {
          try {
            urls.push(await uploadImage(p));
          } catch {
            // 单张失败跳过
          }
        }
        setImages((prev) => ({ ...prev, [productId]: [...(prev[productId] || []), ...urls] }));
      },
    });
  };

  const removeImage = (productId: string, idx: number) => {
    setImages((prev) => ({
      ...prev,
      [productId]: (prev[productId] || []).filter((_, i) => i !== idx),
    }));
  };

  useEffect(() => {
    if (orderId) getOrder(orderId).then(setOrder).catch(() => {});
  }, [orderId]);

  const submit = () => {
    if (!order) return;
    if (order.items.some((it) => !ratings[it.productId])) {
      Taro.showToast({ title: '请为所有商品打分', icon: 'none' });
      return;
    }
    submitReview({
      orderId,
      anonymous,
      reviews: order.items.map((it) => ({
        productId: it.productId,
        rating: ratings[it.productId],
        content: contents[it.productId] || '',
        images: images[it.productId] || [],
      })),
    })
      .then(() => {
        Taro.showToast({ title: '评价成功', icon: 'success' });
        setTimeout(() => Taro.navigateBack(), 800);
      })
      .catch(() => {});
  };

  if (!order) {
    return (
      <View className="loading">
        <Text>加载中...</Text>
      </View>
    );
  }

  return (
    <View className="page-review">
      {order.items.map((it) => (
        <View key={it.productId} className="review-card">
          <Text className="review-card__name">{it.name}</Text>
          <View className="stars">
            {[1, 2, 3, 4, 5].map((n) => (
              <Text
                key={n}
                className={`star ${(ratings[it.productId] || 0) >= n ? 'star--on' : ''}`}
                onClick={() => setRatings({ ...ratings, [it.productId]: n })}
              >
                ★
              </Text>
            ))}
          </View>
          <Textarea
            className="review-card__input"
            placeholder="说说味道、包装、物流…(选填)"
            value={contents[it.productId] || ''}
            onInput={(e) => setContents({ ...contents, [it.productId]: e.detail.value })}
          />
          <View className="img-row">
            {(images[it.productId] || []).map((u, idx) => (
              <View
                key={idx}
                className="img-item"
                onClick={() => removeImage(it.productId, idx)}
              >
                <Image className="img-item__img" src={u} mode="aspectFill" />
                <Text className="img-item__del">×</Text>
              </View>
            ))}
            {(images[it.productId] || []).length < 6 ? (
              <View className="img-add" onClick={() => addImages(it.productId)}>
                <Text className="img-add__plus">+</Text>
                <Text className="img-add__text">晒图</Text>
              </View>
            ) : null}
          </View>
        </View>
      ))}

      <View className="anon-row" onClick={() => setAnonymous(!anonymous)}>
        <Text className={`anon-check ${anonymous ? 'anon-check--on' : ''}`}>
          {anonymous ? '✓' : ''}
        </Text>
        <Text>匿名评价</Text>
      </View>

      <View className="submit-bar">
        <View className="btn-primary submit-bar__btn" onClick={submit}>
          提交评价
        </View>
      </View>
    </View>
  );
}
