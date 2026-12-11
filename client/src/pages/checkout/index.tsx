import { useState, useEffect } from 'react';
import { View, Text, Textarea, Image } from '@tarojs/components';
import Taro, { useRouter, useDidShow } from '@tarojs/taro';
import { getProduct, createOrder, payOrder, getAddresses } from '../../services/api';
import { getCart, saveCart } from '../../utils/cart';
import { calcFreight } from '../../utils/freight';
import { requestSubscribe, SHIP_TPL_ID } from '../../utils/subscribe';
import { chooseAddress } from '../../utils/wx';
import { fen2yuan, getFoodEmoji } from '../../utils/format';
import type { Address } from '../../types';
import './index.scss';

interface CheckoutItem {
  productId: string;
  merchantId?: string;
  name: string;
  price: number;
  freight: number;
  qty: number;
  image?: string;
}

export default function Checkout() {
  const router = useRouter();
  const productId = router.params.productId || '';
  const qty = Number(router.params.qty || 1);
  const [items, setItems] = useState<CheckoutItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [address, setAddress] = useState<Address | null>(null);
  const [remark, setRemark] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // 优先读购物车结算项,否则走单商品(立即购买)
  useEffect(() => {
    const checkoutItems = Taro.getStorageSync('checkoutItems');
    if (checkoutItems && checkoutItems.length) {
      setItems(
        checkoutItems.map((i: any) => ({
          productId: i.productId,
          merchantId: i.merchantId,
          name: i.name,
          price: i.price,
          freight: i.freight,
          qty: i.qty,
          image: i.image,
        })),
      );
      setLoading(false);
    } else if (productId) {
      getProduct(productId)
        .then((p) => {
          setItems([
            {
              productId: p._id,
              merchantId:
                typeof p.merchantId === 'object' ? p.merchantId._id : p.merchantId,
              name: p.name,
              price: p.price,
              freight: p.freight,
              qty,
              image: p.images?.[0],
            },
          ]);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [productId, qty]);

  // 每次回到本页刷新地址(支持从地址页选择返回)
  useDidShow(() => {
    const sel = Taro.getStorageSync('selectedAddress');
    if (sel) {
      setAddress(sel);
      return;
    }
    getAddresses()
      .then((list) => {
        if (list?.length) setAddress(list.find((a) => a.isDefault) || list[0]);
      })
      .catch(() => {});
  });

  const totalAmount = items.reduce((s, i) => s + i.price * i.qty, 0);
  const totalFreight = calcFreight(items);
  const total = totalAmount + totalFreight;

  const goChoose = () => Taro.navigateTo({ url: '/pages/address/index?select=1' });

  const importWx = async () => {
    const addr = await chooseAddress();
    if (!addr) return;
    setAddress(addr);
    Taro.setStorageSync('selectedAddress', addr);
  };

  const submit = async () => {
    // 用户主动点击提交时,请求发货通知订阅授权(模板 ID 为空则跳过)
    requestSubscribe([SHIP_TPL_ID]);
    if (!address || !address.name || !address.phone || !address.detail) {
      Taro.showToast({ title: '请先选择收货地址', icon: 'none' });
      return;
    }
    if (items.length === 0) {
      Taro.showToast({ title: '没有可结算的商品', icon: 'none' });
      return;
    }
    setSubmitting(true);
    try {
      const order = await createOrder({
        items: items.map((i) => ({ productId: i.productId, qty: i.qty })),
        address: {
          name: address.name,
          phone: address.phone,
          province: address.province,
          city: address.city,
          district: address.district,
          detail: address.detail,
        },
        remark,
      });
      // 结算成功后,从购物车移除已购项并清空结算缓存
      const purchased = new Set(items.map((i) => i.productId));
      saveCart(getCart().filter((c) => !purchased.has(c.productId)));
      Taro.removeStorageSync('checkoutItems');

      const payRes = await payOrder(order._id);
      if (payRes.mock) {
        Taro.showToast({ title: '支付成功(模拟)', icon: 'success' });
        setTimeout(() => {
          Taro.redirectTo({ url: `/pages/order-detail/index?id=${order._id}` });
        }, 600);
      } else if (payRes.payParams) {
        Taro.requestPayment({
          ...payRes.payParams,
          success: () => {
            Taro.redirectTo({ url: `/pages/order-detail/index?id=${order._id}` });
          },
          fail: () => {},
        });
      }
    } catch {
      // 错误已在 request 中提示
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View className="loading">
        <Text>加载中...</Text>
      </View>
    );
  }

  if (items.length === 0) {
    return (
      <View className="loading">
        <Text>没有可结算的商品</Text>
      </View>
    );
  }

  return (
    <View className="page-checkout">
      {/* 收货地址 */}
      <View className="card">
        <Text className="block-title">收货地址</Text>
        {address ? (
          <View className="addr-card" onClick={goChoose}>
            <View className="addr-card__info">
              <View className="addr-card__top">
                <Text className="addr-card__name">{address.name}</Text>
                <Text className="addr-card__phone">{address.phone}</Text>
              </View>
              <Text className="addr-card__detail">
                {address.province}
                {address.city}
                {address.district}
                {address.detail}
              </Text>
            </View>
            <Text className="addr-card__arrow">›</Text>
          </View>
        ) : (
          <View className="addr-empty">
            <View className="btn-primary addr-empty__btn" onClick={goChoose}>
              + 选择收货地址
            </View>
            <View className="btn-outline addr-empty__btn" onClick={importWx}>
              微信一键导入
            </View>
          </View>
        )}
      </View>

      {/* 商品 */}
      <View className="card">
        <Text className="block-title">商品</Text>
        {items.map((it) => (
          <View key={it.productId} className="item-row">
            {it.image ? (
              <Image className="item-img" src={it.image} mode="aspectFill" />
            ) : (
              <View className="item-img item-img--empty">
                <Text className="item-emoji">{getFoodEmoji(it.name)}</Text>
              </View>
            )}
            <View className="item-info">
              <Text className="item-name">{it.name}</Text>
              <Text className="item-qty">x{it.qty}</Text>
            </View>
            <Text className="item-price">¥{fen2yuan(it.price * it.qty)}</Text>
          </View>
        ))}
        <View className="fee-row">
          <Text>运费</Text>
          <Text>¥{fen2yuan(totalFreight)}</Text>
        </View>
        <View className="fee-row fee-row--total">
          <Text>合计</Text>
          <Text className="total">¥{fen2yuan(total)}</Text>
        </View>
      </View>

      {/* 备注 */}
      <View className="card">
        <Text className="block-title">备注</Text>
        <Textarea
          className="textarea"
          placeholder="选填:口味偏好等"
          value={remark}
          onInput={(e) => setRemark(e.detail.value)}
        />
      </View>

      <View className="bottom-bar">
        <View className="bottom-bar__price">
          <Text className="bottom-bar__label">应付</Text>
          <Text className="bottom-bar__amount">¥{fen2yuan(total)}</Text>
        </View>
        <View className="btn-primary bottom-bar__btn" onClick={submit}>
          {submitting ? '提交中...' : '提交订单'}
        </View>
      </View>
    </View>
  );
}
