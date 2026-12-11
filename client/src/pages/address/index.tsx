import { useState, useEffect } from 'react';
import { View, Text, Input } from '@tarojs/components';
import Taro, { useRouter } from '@tarojs/taro';
import {
  getAddresses,
  addAddress,
  updateAddress,
  setDefaultAddress,
  deleteAddress,
} from '../../services/api';
import { chooseAddress } from '../../utils/wx';
import type { Address } from '../../types';
import './index.scss';

const EMPTY_ADDR: Address = { name: '', phone: '', province: '', city: '', district: '', detail: '' };

export default function AddressPage() {
  const router = useRouter();
  const isSelect = router.params.select === '1';
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [form, setForm] = useState<Address>(EMPTY_ADDR);
  const [showForm, setShowForm] = useState(false);

  const load = () => {
    getAddresses()
      .then((list) => setAddresses(list || []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const setField = (key: keyof Address) => (e: any) => setForm({ ...form, [key]: e.detail.value });

  const openAdd = () => {
    setForm(EMPTY_ADDR);
    setShowForm(true);
  };

  const openEdit = (a: Address) => {
    setForm({ ...a });
    setShowForm(true);
  };

  const importWx = async () => {
    const addr = await chooseAddress();
    if (!addr) return;
    await addAddress(addr);
    Taro.showToast({ title: '已导入', icon: 'success' });
    load();
  };

  const save = async () => {
    if (!form.name || !form.phone || !form.detail) {
      Taro.showToast({ title: '请填写姓名、电话、详细地址', icon: 'none' });
      return;
    }
    if (form._id) await updateAddress(form._id, form);
    else await addAddress(form);
    Taro.showToast({ title: '已保存', icon: 'success' });
    setShowForm(false);
    load();
  };

  const setDefault = async (id: string) => {
    await setDefaultAddress(id);
    load();
  };

  const remove = async (a: Address) => {
    const res = await Taro.showModal({ title: '删除地址', content: '确认删除该地址?' });
    if (!res.confirm) return;
    await deleteAddress(a._id!);
    load();
  };

  const choose = (a: Address) => {
    if (isSelect) {
      Taro.setStorageSync('selectedAddress', a);
      Taro.navigateBack();
    }
  };

  return (
    <View className="page-address">
      <View className="addr-actions">
        <View className="btn-primary addr-actions__btn" onClick={importWx}>
          微信导入地址
        </View>
        <View className="btn-outline addr-actions__btn" onClick={openAdd}>
          + 手动新增
        </View>
      </View>

      {showForm && (
        <View className="card">
          <Text className="block-title">{form._id ? '编辑地址' : '新增地址'}</Text>
          <Input className="input" placeholder="收货人 *" value={form.name} onInput={setField('name')} />
          <Input className="input" placeholder="手机号 *" type="number" value={form.phone} onInput={setField('phone')} />
          <View className="input-row">
            <Input className="input input--flex" placeholder="省" value={form.province} onInput={setField('province')} />
            <Input className="input input--flex" placeholder="市" value={form.city} onInput={setField('city')} />
            <Input className="input input--flex" placeholder="区/县" value={form.district} onInput={setField('district')} />
          </View>
          <Input className="input" placeholder="详细地址 *" value={form.detail} onInput={setField('detail')} />
          <View className="btn-primary" onClick={save}>
            保存
          </View>
        </View>
      )}

      {addresses.length === 0 && !showForm ? (
        <View className="empty">
          <Text className="empty__icon">📭</Text>
          <Text className="empty__text">还没有收货地址</Text>
          <Text className="empty__hint">点上方「微信导入」或「手动新增」</Text>
        </View>
      ) : (
        addresses.map((a) => (
          <View key={a._id} className="card addr-item" onClick={() => choose(a)}>
            <View className="addr-item__top">
              <Text className="addr-item__name">{a.name}</Text>
              <Text className="addr-item__phone">{a.phone}</Text>
              {a.isDefault ? <Text className="addr-item__tag">默认</Text> : null}
            </View>
            <Text className="addr-item__detail">
              {a.province}
              {a.city}
              {a.district}
              {a.detail}
            </Text>
            <View className="addr-item__ops">
              <Text
                className="addr-item__op"
                onClick={(e) => {
                  e.stopPropagation();
                  setDefault(a._id!);
                }}
              >
                设为默认
              </Text>
              <Text
                className="addr-item__op"
                onClick={(e) => {
                  e.stopPropagation();
                  openEdit(a);
                }}
              >
                编辑
              </Text>
              <Text
                className="addr-item__op addr-item__op--danger"
                onClick={(e) => {
                  e.stopPropagation();
                  remove(a);
                }}
              >
                删除
              </Text>
            </View>
          </View>
        ))
      )}
    </View>
  );
}
