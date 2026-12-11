import { useState, useEffect } from 'react';
import { View, Text, Input, Textarea } from '@tarojs/components';
import Taro from '@tarojs/taro';
import {
  merchantGetProducts,
  merchantCreateProduct,
  merchantSetProductStatus,
  merchantGetOrders,
  shipOrder,
  handleRefund,
} from '../../services/api';
import { fen2yuan, ORDER_STATUS_TEXT, REFUND_STATUS_TEXT } from '../../utils/format';
import type { Product, Order } from '../../types';
import './index.scss';

const TABS = [
  { key: 'products', label: '商品管理' },
  { key: 'orders', label: '订单发货' },
];

const EMPTY_PRODUCT = {
  name: '',
  subtitle: '',
  price: '',
  freight: '',
  stock: '',
  shippingType: 'cold' as 'cold' | 'normal',
  cookGuide: '',
  traceInfo: '',
  description: '',
};

export default function MerchantConsole() {
  const [tab, setTab] = useState('products');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [pForm, setPForm] = useState(EMPTY_PRODUCT);

  const loadAll = () => {
    merchantGetProducts()
      .then((list) => setProducts(list || []))
      .catch(() => {});
    merchantGetOrders()
      .then((list) => setOrders(list || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, []);

  const toggleStatus = async (id: string, status: string) => {
    await merchantSetProductStatus(id, status);
    loadAll();
  };

  const doShip = async (id: string) => {
    const res = await Taro.showModal({
      title: '填写物流单号',
      editable: true,
      placeholderText: '顺丰单号',
    });
    if (res.confirm && res.content) {
      await shipOrder(id, res.content);
      Taro.showToast({ title: '已发货', icon: 'success' });
      loadAll();
    }
  };

  const doRefund = async (id: string, approve: boolean) => {
    await handleRefund(id, approve);
    Taro.showToast({ title: approve ? '已退款' : '已拒绝', icon: 'success' });
    loadAll();
  };

  const createProduct = async () => {
    if (!pForm.name || !pForm.price) {
      Taro.showToast({ title: '请填写商品名和价格', icon: 'none' });
      return;
    }
    await merchantCreateProduct({
      name: pForm.name,
      subtitle: pForm.subtitle,
      price: Math.round(Number(pForm.price) * 100),
      freight: Math.round(Number(pForm.freight || 0) * 100),
      stock: Number(pForm.stock || 0),
      shippingType: pForm.shippingType,
      cookGuide: pForm.cookGuide,
      traceInfo: pForm.traceInfo,
      description: pForm.description,
    });
    Taro.showToast({ title: '已上架', icon: 'success' });
    setShowAdd(false);
    setPForm(EMPTY_PRODUCT);
    loadAll();
  };

  return (
    <View className="page-merchant">
      <View className="tabs">
        {TABS.map((t) => (
          <View
            key={t.key}
            className={`tab ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)}
          >
            <Text>{t.label}</Text>
          </View>
        ))}
      </View>

      {tab === 'products' && (
        <View className="section">
          <View className="btn-primary add-btn" onClick={() => setShowAdd(!showAdd)}>
            {showAdd ? '收起' : '+ 添加商品'}
          </View>

          {showAdd && (
            <View className="card add-form">
              <Text className="block-title">添加商品(上架后自动进入你的地区名录)</Text>
              <Input
                className="input"
                placeholder="商品名 *"
                value={pForm.name}
                onInput={(e) => setPForm({ ...pForm, name: e.detail.value })}
              />
              <Input
                className="input"
                placeholder="副标题"
                value={pForm.subtitle}
                onInput={(e) => setPForm({ ...pForm, subtitle: e.detail.value })}
              />
              <View className="input-row">
                <Input
                  className="input input--flex"
                  placeholder="价格(元) *"
                  type="digit"
                  value={pForm.price}
                  onInput={(e) => setPForm({ ...pForm, price: e.detail.value })}
                />
                <Input
                  className="input input--flex"
                  placeholder="运费(元)"
                  type="digit"
                  value={pForm.freight}
                  onInput={(e) => setPForm({ ...pForm, freight: e.detail.value })}
                />
                <Input
                  className="input input--flex"
                  placeholder="库存"
                  type="number"
                  value={pForm.stock}
                  onInput={(e) => setPForm({ ...pForm, stock: e.detail.value })}
                />
              </View>
              <View className="seg-row">
                <View
                  className={`seg ${pForm.shippingType === 'cold' ? 'active' : ''}`}
                  onClick={() => setPForm({ ...pForm, shippingType: 'cold' })}
                >
                  <Text>冷链</Text>
                </View>
                <View
                  className={`seg ${pForm.shippingType === 'normal' ? 'active' : ''}`}
                  onClick={() => setPForm({ ...pForm, shippingType: 'normal' })}
                >
                  <Text>常温</Text>
                </View>
              </View>
              <Textarea
                className="textarea"
                placeholder="还原说明(怎么吃)"
                value={pForm.cookGuide}
                onInput={(e) => setPForm({ ...pForm, cookGuide: e.detail.value })}
              />
              <Input
                className="input"
                placeholder="溯源信息(产地/作坊/生产日期)"
                value={pForm.traceInfo}
                onInput={(e) => setPForm({ ...pForm, traceInfo: e.detail.value })}
              />
              <Textarea
                className="textarea"
                placeholder="商品介绍"
                value={pForm.description}
                onInput={(e) => setPForm({ ...pForm, description: e.detail.value })}
              />
              <View className="btn-primary" onClick={createProduct}>
                保存并上架
              </View>
            </View>
          )}

          {products.length === 0 ? (
            <View className="empty">
              <Text>还没有商品,点上方「添加商品」</Text>
            </View>
          ) : (
            products.map((p) => (
              <View key={p._id} className="card product-row">
                <View className="product-info">
                  <Text className="product-name">{p.name}</Text>
                  <Text className="product-sub">
                    ¥{fen2yuan(p.price)} · 库存{p.stock} · {p.shippingType === 'cold' ? '冷链' : '常温'}
                  </Text>
                  <Text className="product-status">
                    状态:{p.status === 'on' ? '已上架' : '已下架'}
                  </Text>
                </View>
                <View
                  className={`toggle-btn ${p.status === 'on' ? 'on' : ''}`}
                  onClick={() => toggleStatus(p._id, p.status === 'on' ? 'off' : 'on')}
                >
                  <Text>{p.status === 'on' ? '下架' : '上架'}</Text>
                </View>
              </View>
            ))
          )}
        </View>
      )}

      {tab === 'orders' && (
        <View className="section">
          {orders.length === 0 ? (
            <View className="empty">
              <Text>暂无订单</Text>
            </View>
          ) : (
            orders.map((o) => (
              <View key={o._id} className="card">
                <View className="row-between">
                  <Text className="order-no">{o.orderNo}</Text>
                  <Text className="order-status">
                    {ORDER_STATUS_TEXT[o.status]}
                    {o.refundStatus && o.refundStatus !== 'none'
                      ? ` · ${REFUND_STATUS_TEXT[o.refundStatus]}`
                      : ''}
                  </Text>
                </View>
                <Text className="order-line">
                  {o.items.map((it) => `${it.name}x${it.qty}`).join('、')}
                </Text>
                <Text className="order-line">
                  收货:{o.address?.name} {o.address?.phone} {o.address?.province}
                  {o.address?.city}
                  {o.address?.district}
                  {o.address?.detail}
                </Text>
                <Text className="order-line">实付 ¥{fen2yuan(o.payAmount)}</Text>
                {o.trackingNo ? <Text className="order-line">单号:{o.trackingNo}</Text> : null}
                {o.refundStatus === 'applied' ? (
                  <Text className="order-line refund-line">
                    退款申请:{o.refundReason || '无'}
                  </Text>
                ) : null}
                {o.status === 'paid' && (
                  <View className="action-row">
                    <View className="btn-primary action-btn" onClick={() => doShip(o._id)}>
                      发货
                    </View>
                  </View>
                )}
                {o.refundStatus === 'applied' && (
                  <View className="action-row">
                    <View
                      className="btn-primary action-btn"
                      onClick={() => doRefund(o._id, true)}
                    >
                      同意退款
                    </View>
                    <View
                      className="btn-outline action-btn"
                      onClick={() => doRefund(o._id, false)}
                    >
                      拒绝
                    </View>
                  </View>
                )}
              </View>
            ))
          )}
        </View>
      )}
    </View>
  );
}
