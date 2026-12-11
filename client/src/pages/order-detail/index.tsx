import { useState, useEffect } from 'react';
import { View, Text, Image } from '@tarojs/components';
import Taro, { useRouter } from '@tarojs/taro';
import { getOrder, payOrder, confirmOrder, cancelOrder, getOrderTrace, applyRefund } from '../../services/api';
import { fen2yuan, ORDER_STATUS_TEXT, REFUND_STATUS_TEXT } from '../../utils/format';
import type { Order, TraceNode } from '../../types';
import './index.scss';

export default function OrderDetail() {
  const router = useRouter();
  const id = router.params.id || '';
  const [order, setOrder] = useState<Order | null>(null);
  const [traces, setTraces] = useState<TraceNode[]>([]);

  const load = () => {
    getOrder(id)
      .then(setOrder)
      .catch(() => {});
  };

  useEffect(() => {
    if (id) load();
  }, [id]);

  useEffect(() => {
    if (order?.trackingNo) {
      getOrderTrace(id)
        .then((r) => setTraces(r.list || []))
        .catch(() => {});
    }
  }, [order?.trackingNo, id]);

  if (!order) {
    return (
      <View className="loading">
        <Text>加载中...</Text>
      </View>
    );
  }

  const a = order.address || {};

  const pay = () => {
    payOrder(id)
      .then((res) => {
        if (res.mock) {
          Taro.showToast({ title: '支付成功(模拟)', icon: 'success' });
          setTimeout(load, 600);
        } else if (res.payParams) {
          Taro.requestPayment({
            ...res.payParams,
            success: () => setTimeout(load, 600),
            fail: () => {},
          });
        }
      })
      .catch(() => {});
  };

  const doRefund = () => {
    Taro.showModal({
      title: '申请退款',
      editable: true,
      placeholderText: '请填写退款原因',
    }).then((res) => {
      if (res.confirm) {
        applyRefund(id, res.content || '')
          .then(load)
          .catch(() => {});
      }
    });
  };

  return (
    <View className="page-order-detail">
      <View className="status-banner">
        <Text className="status-banner__text">{ORDER_STATUS_TEXT[order.status]}</Text>
        <Text className="status-banner__hint">
          {order.status === 'pending'
            ? '请尽快完成支付'
            : order.status === 'shipped'
              ? `物流单号:${order.trackingNo || '—'}`
              : order.status === 'paid'
                ? '商家正在备货,请耐心等待'
                : ''}
        </Text>
        {order.refundStatus && order.refundStatus !== 'none' ? (
          <Text className="status-banner__refund">
            {REFUND_STATUS_TEXT[order.refundStatus]}
            {order.refundReason ? `:${order.refundReason}` : ''}
          </Text>
        ) : null}
      </View>

      <View className="card">
        <Text className="block-title">收货地址</Text>
        <Text className="addr-name">
          {a.name} {a.phone}
        </Text>
        <Text className="addr-detail">
          {a.province}
          {a.city}
          {a.district}
          {a.detail}
        </Text>
      </View>

      <View className="card">
        <Text className="block-title">商品清单</Text>
        {order.items.map((it) => (
          <View key={it.productId} className="order-item">
            <Image className="order-item__img" src={it.image} mode="aspectFill" />
            <View className="order-item__info">
              <Text className="order-item__name">{it.name}</Text>
              <Text className="order-item__qty">x{it.qty}</Text>
            </View>
            <Text className="order-item__price">¥{fen2yuan(it.price)}</Text>
          </View>
        ))}
        <View className="fee-row">
          <Text>商品金额</Text>
          <Text>¥{fen2yuan(order.totalAmount)}</Text>
        </View>
        <View className="fee-row">
          <Text>运费</Text>
          <Text>¥{fen2yuan(order.freight)}</Text>
        </View>
        <View className="fee-row fee-row--total">
          <Text>实付</Text>
          <Text className="total">¥{fen2yuan(order.payAmount)}</Text>
        </View>
      </View>

      {order.trackingNo ? (
        <View className="card">
          <Text className="block-title">物流轨迹</Text>
          {traces.length === 0 ? (
            <Text className="trace-empty">暂无轨迹信息</Text>
          ) : (
            traces.map((t, i) => (
              <View key={i} className={`trace-node ${i === 0 ? 'trace-node--latest' : ''}`}>
                <View className="trace-node__dot" />
                <View className="trace-node__body">
                  <Text className="trace-node__status">{t.status}</Text>
                  <Text className="trace-node__desc">{t.desc}</Text>
                  <Text className="trace-node__time">{t.time}</Text>
                </View>
              </View>
            ))
          )}
        </View>
      ) : null}

      <View className="card">
        <Text className="block-title">订单信息</Text>
        <View className="info-row">
          <Text>订单编号</Text>
          <Text>{order.orderNo}</Text>
        </View>
        <View className="info-row">
          <Text>下单时间</Text>
          <Text>{order.createdAt}</Text>
        </View>
        {order.trackingNo ? (
          <View className="info-row">
            <Text>物流单号</Text>
            <Text>{order.trackingNo}</Text>
          </View>
        ) : null}
        {order.remark ? (
          <View className="info-row">
            <Text>备注</Text>
            <Text>{order.remark}</Text>
          </View>
        ) : null}
      </View>

      <View className="bottom-bar">
        {order.status === 'pending' && (
          <View
            className="btn-outline action-btn"
            onClick={() => cancelOrder(id).then(load).catch(() => {})}
          >
            取消订单
          </View>
        )}
        {order.status === 'pending' && (
          <View className="btn-primary action-btn" onClick={pay}>
            立即支付
          </View>
        )}
        {order.status === 'shipped' && (
          <View
            className="btn-primary action-btn"
            onClick={() => confirmOrder(id).then(load).catch(() => {})}
          >
            确认收货
          </View>
        )}
        {order.status === 'completed' && (
          <View
            className="btn-primary action-btn"
            onClick={() => Taro.navigateTo({ url: `/pages/review/index?orderId=${id}` })}
          >
            评价
          </View>
        )}
        {order.payStatus === 'paid' &&
          (!order.refundStatus || order.refundStatus === 'none') &&
          order.status !== 'cancelled' && (
            <View className="btn-outline action-btn" onClick={doRefund}>
              申请退款
            </View>
          )}
      </View>
    </View>
  );
}
