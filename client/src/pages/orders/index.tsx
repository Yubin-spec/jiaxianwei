import { useState, useEffect } from 'react';
import { View, Text, Image } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { getOrders, payOrder, cancelOrder, confirmOrder } from '../../services/api';
import { fen2yuan, ORDER_STATUS_TEXT } from '../../utils/format';
import type { Order } from '../../types';
import './index.scss';

const TABS = [
  { key: '', label: '全部' },
  { key: 'pending', label: '待支付' },
  { key: 'paid', label: '待发货' },
  { key: 'shipped', label: '已发货' },
  { key: 'completed', label: '已完成' },
];

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [active, setActive] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const load = (status?: string, p = 1) => {
    getOrders(status, p)
      .then((r) => {
        setOrders((prev) => (p === 1 ? r.list || [] : [...prev, ...(r.list || [])]));
        setPage(p);
        setHasMore(r.hasMore);
      })
      .catch(() => {});
  };

  const loadMore = () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    getOrders(active || undefined, page + 1)
      .then((r) => {
        setOrders((prev) => [...prev, ...(r.list || [])]);
        setPage(page + 1);
        setHasMore(r.hasMore);
      })
      .catch(() => {})
      .finally(() => setLoadingMore(false));
  };

  useEffect(() => {
    load(active || undefined);
  }, [active]);

  const goDetail = (id: string) => Taro.navigateTo({ url: `/pages/order-detail/index?id=${id}` });

  const handlePay = (e: any, id: string) => {
    e.stopPropagation();
    payOrder(id)
      .then((res) => {
        if (res.mock) {
          Taro.showToast({ title: '支付成功(模拟)', icon: 'success' });
          load(active || undefined);
        }
      })
      .catch(() => {});
  };

  const handleCancel = (e: any, id: string) => {
    e.stopPropagation();
    cancelOrder(id)
      .then(() => load(active || undefined))
      .catch(() => {});
  };

  const handleConfirm = (e: any, id: string) => {
    e.stopPropagation();
    confirmOrder(id)
      .then(() => load(active || undefined))
      .catch(() => {});
  };

  return (
    <View className="page-orders">
      <View className="tabs">
        {TABS.map((t) => (
          <View
            key={t.key}
            className={`tab ${active === t.key ? 'active' : ''}`}
            onClick={() => setActive(t.key)}
          >
            <Text>{t.label}</Text>
          </View>
        ))}
      </View>

      {orders.length === 0 ? (
        <View className="empty">
          <Text className="empty__icon">📦</Text>
          <Text className="empty__text">暂无订单</Text>
        </View>
      ) : (
        <View className="order-list">
          {orders.map((o) => (
            <View key={o._id} className="order-card" onClick={() => goDetail(o._id)}>
              <View className="order-head">
                <Text className="order-no">{o.orderNo}</Text>
                <Text className="order-status">{ORDER_STATUS_TEXT[o.status]}</Text>
              </View>
              {o.items.map((it) => (
                <View key={it.productId} className="order-item">
                  <Image className="order-item__img" src={it.image} mode="aspectFill" />
                  <View className="order-item__info">
                    <Text className="order-item__name">{it.name}</Text>
                    <Text className="order-item__qty">x{it.qty}</Text>
                  </View>
                  <Text className="order-item__price">¥{fen2yuan(it.price)}</Text>
                </View>
              ))}
              <View className="order-foot">
                <Text className="order-total">实付 ¥{fen2yuan(o.payAmount)}</Text>
              </View>
              <View className="order-actions">
                {o.status === 'pending' && (
                  <>
                    <View className="btn-outline action-btn" onClick={(e) => handleCancel(e, o._id)}>
                      取消
                    </View>
                    <View className="btn-primary action-btn" onClick={(e) => handlePay(e, o._id)}>
                      去支付
                    </View>
                  </>
                )}
                {o.status === 'shipped' && (
                  <View className="btn-primary action-btn" onClick={(e) => handleConfirm(e, o._id)}>
                    确认收货
                  </View>
                )}
              </View>
            </View>
          ))}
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
