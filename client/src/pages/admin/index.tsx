import { useState, useEffect } from 'react';
import { View, Text, Image, Input, Textarea, Picker } from '@tarojs/components';
import Taro from '@tarojs/taro';
import {
  getApplications,
  reviewMerchant,
  adminGetProducts,
  adminSetProductStatus,
  adminGetOrders,
  shipOrder,
  adminCreateProduct,
  adminGetMerchants,
} from '../../services/api';
import { fen2yuan, ORDER_STATUS_TEXT, MERCHANT_STATUS_TEXT } from '../../utils/format';
import { previewImage } from '../../utils/wx';
import type { Merchant, Product, Order } from '../../types';
import './index.scss';

const TABS = [
  { key: 'applications', label: '入驻审核' },
  { key: 'products', label: '商品管理' },
  { key: 'orders', label: '订单发货' },
];

export default function Admin() {
  const [tab, setTab] = useState('applications');
  const [applications, setApplications] = useState<Merchant[]>([]);
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [showAdd, setShowAdd] = useState(false);

  const [pForm, setPForm] = useState({
    merchantId: '',
    name: '',
    subtitle: '',
    price: '',
    freight: '',
    stock: '',
    shippingType: 'cold' as 'cold' | 'normal',
    cookGuide: '',
    traceInfo: '',
    description: '',
  });

  const loadAll = () => {
    getApplications()
      .then((list) => setApplications(list || []))
      .catch(() => {});
    adminGetMerchants()
      .then((m) => {
        setMerchants(m || []);
        if (m?.length) {
          setPForm((f) => ({ ...f, merchantId: f.merchantId || m[0]._id }));
        }
      })
      .catch(() => {});
    adminGetProducts()
      .then((list) => setProducts(list || []))
      .catch(() => {});
    adminGetOrders()
      .then((list) => setOrders(list || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, []);

  const doReview = async (id: string, approve: boolean) => {
    if (approve) {
      await reviewMerchant(id, true);
      Taro.showToast({ title: '已通过', icon: 'success' });
    } else {
      const res = await Taro.showModal({
        title: '驳回申请',
        editable: true,
        placeholderText: '请输入驳回原因',
      });
      if (!res.confirm) return;
      await reviewMerchant(id, false, res.content);
      Taro.showToast({ title: '已驳回', icon: 'none' });
    }
    loadAll();
  };

  const toggleStatus = async (id: string, status: string) => {
    await adminSetProductStatus(id, status);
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

  const createProduct = async () => {
    if (!pForm.merchantId || !pForm.name || !pForm.price) {
      Taro.showToast({ title: '请填写商家、商品名、价格', icon: 'none' });
      return;
    }
    await adminCreateProduct({
      merchantId: pForm.merchantId,
      name: pForm.name,
      subtitle: pForm.subtitle,
      price: Math.round(Number(pForm.price) * 100),
      freight: Math.round(Number(pForm.freight || 0) * 100),
      stock: Number(pForm.stock || 0),
      shippingType: pForm.shippingType,
      cookGuide: pForm.cookGuide,
      traceInfo: pForm.traceInfo,
      description: pForm.description,
      status: 'on',
    });
    Taro.showToast({ title: '已添加', icon: 'success' });
    setShowAdd(false);
    setPForm((f) => ({
      ...f,
      name: '',
      subtitle: '',
      price: '',
      freight: '',
      stock: '',
      cookGuide: '',
      traceInfo: '',
      description: '',
    }));
    loadAll();
  };

  const merchantNames = merchants.map((m) => m.name);
  const merchantIndex = merchants.findIndex((m) => m._id === pForm.merchantId);

  return (
    <View className="page-admin">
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

      {/* 入驻审核 */}
      {tab === 'applications' && (
        <View className="section">
          {applications.length === 0 ? (
            <View className="empty">
              <Text>暂无入驻申请</Text>
            </View>
          ) : (
            applications.map((m) => (
              <View key={m._id} className="card">
                <View className="row-between">
                  <Text className="app-name">{m.name}</Text>
                  <Text className={`status status--${m.status}`}>
                    {MERCHANT_STATUS_TEXT[m.status]}
                  </Text>
                </View>
                <Text className="app-line">
                  联系人:{m.contactName} {m.contactPhone}
                </Text>
                <Text className="app-line">
                  地区:{m.region} · 品类:{m.category}
                </Text>
                {m.intro ? <Text className="app-line">介绍:{m.intro}</Text> : null}
                {m.reviewNote ? <Text className="app-line">备注:{m.reviewNote}</Text> : null}
                <View className="cert-row">
                  {m.licenseUrl ? (
                    <Image
                      className="cert-img"
                      src={m.licenseUrl}
                      mode="aspectFill"
                      onClick={() => previewImage([m.licenseUrl!])}
                    />
                  ) : null}
                  {m.foodLicenseUrl ? (
                    <Image
                      className="cert-img"
                      src={m.foodLicenseUrl}
                      mode="aspectFill"
                      onClick={() => previewImage([m.foodLicenseUrl!])}
                    />
                  ) : null}
                  {m.photos?.map((p, i) => (
                    <Image
                      key={i}
                      className="cert-img"
                      src={p}
                      mode="aspectFill"
                      onClick={() => previewImage(m.photos!, p)}
                    />
                  ))}
                </View>
                {m.status === 'pending' && (
                  <View className="action-row">
                    <View className="btn-outline action-btn" onClick={() => doReview(m._id, false)}>
                      驳回
                    </View>
                    <View className="btn-primary action-btn" onClick={() => doReview(m._id, true)}>
                      通过
                    </View>
                  </View>
                )}
              </View>
            ))
          )}
        </View>
      )}

      {/* 商品管理 */}
      {tab === 'products' && (
        <View className="section">
          <View className="btn-primary add-btn" onClick={() => setShowAdd(!showAdd)}>
            {showAdd ? '收起' : '+ 添加商品'}
          </View>

          {showAdd && (
            <View className="card add-form">
              <Text className="block-title">添加商品</Text>
              <Picker
                mode="selector"
                range={merchantNames}
                onChange={(e) =>
                  setPForm({ ...pForm, merchantId: merchants[Number(e.detail.value)]?._id || '' })
                }
              >
                <View className="picker">
                  <Text>商家:{merchants[merchantIndex]?.name || '请选择'}</Text>
                </View>
              </Picker>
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
                保存商品
              </View>
            </View>
          )}

          {products.map((p) => (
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
          ))}
        </View>
      )}

      {/* 订单发货 */}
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
                  <Text className="order-status">{ORDER_STATUS_TEXT[o.status]}</Text>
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
                {o.status === 'paid' && (
                  <View className="action-row">
                    <View className="btn-primary action-btn" onClick={() => doShip(o._id)}>
                      发货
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
