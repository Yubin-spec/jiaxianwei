import { useState, useEffect } from 'react';
import { View, Text } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useUserStore } from '../../stores/user';
import { MERCHANT_STATUS_TEXT } from '../../utils/format';
import { getMyApplication } from '../../services/api';
import type { Merchant } from '../../types';
import './index.scss';

export default function Profile() {
  const { user } = useUserStore();
  const [application, setApplication] = useState<Merchant | null>(null);

  useEffect(() => {
    if (user) {
      getMyApplication()
        .then(setApplication)
        .catch(() => {});
    }
  }, [user]);

  const nav = (url: string) => Taro.navigateTo({ url });

  const roleText =
    user?.role === 'admin' ? '平台管理员' : user?.role === 'merchant' ? '认证商家' : '用户';

  return (
    <View className="page-profile">
      <View className="user-card">
        <View className="user-card__avatar">👤</View>
        <View className="user-card__info">
          <Text className="user-card__name">{user?.nickname || '游子'}</Text>
          <Text className="user-card__role">{roleText}</Text>
        </View>
      </View>

      <View className="card menu">
        <View className="menu-item" onClick={() => Taro.switchTab({ url: '/pages/orders/index' })}>
          <Text>我的订单</Text>
          <Text className="menu-arrow">›</Text>
        </View>
        <View className="menu-item" onClick={() => nav('/pages/address/index')}>
          <Text>收货地址</Text>
          <Text className="menu-arrow">›</Text>
        </View>
        <View className="menu-item" onClick={() => nav('/pages/merchant-apply/index')}>
          <Text>商家入驻</Text>
          {application ? (
            <Text className="menu-status">{MERCHANT_STATUS_TEXT[application.status]}</Text>
          ) : (
            <Text className="menu-arrow">›</Text>
          )}
        </View>
        {user?.role === 'merchant' && (
          <View className="menu-item" onClick={() => nav('/pages/merchant/index')}>
            <Text>商家后台</Text>
            <Text className="menu-arrow">›</Text>
          </View>
        )}
        {user?.role === 'admin' && (
          <View className="menu-item" onClick={() => nav('/pages/admin/index')}>
            <Text>管理后台</Text>
            <Text className="menu-arrow">›</Text>
          </View>
        )}
      </View>

      <View className="card story">
        <Text className="story__title">关于家乡味</Text>
        <Text className="story__text">
          为在他乡拼搏的游子,提供官方认证、还原家乡味道的美食平台。始于甘肃平凉,走向更远。
        </Text>
      </View>
    </View>
  );
}
