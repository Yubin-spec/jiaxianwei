import { useState, useEffect } from 'react';
import { View, Text, Image } from '@tarojs/components';
import { useRouter } from '@tarojs/taro';
import { getReviews } from '../../services/api';
import { previewImage } from '../../utils/wx';
import type { Review } from '../../types';
import './index.scss';

const star = (n: number) => '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n);

export default function Reviews() {
  const router = useRouter();
  const merchantId = router.params.merchantId || '';
  const name = router.params.name || '';
  const rating = Number(router.params.rating || 0);
  const ratingCount = Number(router.params.ratingCount || 0);
  const [list, setList] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const load = (p = 1) => {
    getReviews(merchantId, p)
      .then((r) => {
        setList((prev) => (p === 1 ? r.list || [] : [...prev, ...(r.list || [])]));
        setPage(p);
        setHasMore(r.hasMore);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  const loadMore = () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    getReviews(merchantId, page + 1)
      .then((r) => {
        setList((prev) => [...prev, ...(r.list || [])]);
        setPage(page + 1);
        setHasMore(r.hasMore);
      })
      .catch(() => {})
      .finally(() => setLoadingMore(false));
  };

  useEffect(() => {
    load(1);
  }, [merchantId]);

  return (
    <View className="page-reviews">
      <View className="summary">
        <Text className="summary__score">{rating > 0 ? rating.toFixed(1) : '暂无'}</Text>
        <View className="summary__right">
          <Text className="summary__stars">{star(Math.round(rating))}</Text>
          <Text className="summary__count">
            {ratingCount} 条评价 · {name}
          </Text>
        </View>
      </View>

      {loading ? (
        <View className="empty">
          <Text>加载中...</Text>
        </View>
      ) : list.length === 0 ? (
        <View className="empty">
          <Text>还没有评价,快来第一个评价吧</Text>
        </View>
      ) : (
        <View className="list">
          {list.map((r) => {
            const uname =
              typeof r.userId === 'object' ? r.userId.nickname || '用户' : '用户';
            const pname = typeof r.productId === 'object' ? r.productId.name : '';
            return (
              <View key={r._id} className="review-item">
                <View className="review-item__head">
                  <View className="avatar">{r.anonymous ? '匿' : uname.slice(0, 1)}</View>
                  <View className="review-item__meta">
                    <Text className="review-item__name">
                      {r.anonymous ? '匿名用户' : uname}
                    </Text>
                    <Text className="review-item__stars">{star(r.rating)}</Text>
                  </View>
                  <Text className="review-item__date">{(r.createdAt || '').slice(0, 10)}</Text>
                </View>
                {pname ? <Text className="review-item__product">{pname}</Text> : null}
                {r.content ? <Text className="review-item__content">{r.content}</Text> : null}
                {r.images && r.images.length > 0 ? (
                  <View className="review-item__imgs">
                    {r.images.map((img, i) => (
                      <Image
                        key={i}
                        className="review-item__img"
                        src={img}
                        mode="aspectFill"
                        onClick={() => previewImage(r.images!, img)}
                      />
                    ))}
                  </View>
                ) : null}
              </View>
            );
          })}
          {hasMore && (
            <View className="load-more" onClick={loadMore}>
              <Text>{loadingMore ? '加载中...' : '加载更多'}</Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
}
