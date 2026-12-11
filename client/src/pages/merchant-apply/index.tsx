import { useState, useEffect } from 'react';
import { View, Text, Input, Textarea, Image, Picker } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { applyMerchant, getMyApplication, uploadImage, getRegions } from '../../services/api';
import { chooseImage } from '../../utils/wx';
import { MERCHANT_STATUS_TEXT } from '../../utils/format';
import type { Merchant, Province } from '../../types';
import './index.scss';

const EMPTY_FORM = {
  name: '',
  contactName: '',
  contactPhone: '',
  region: '',
  regionId: '',
  category: '羊肉泡馍',
  intro: '',
  licenseUrl: '',
  foodLicenseUrl: '',
  photos: [] as string[],
};

export default function MerchantApply() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [existing, setExisting] = useState<Merchant | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [provinceIndex, setProvinceIndex] = useState(0);
  const [cityIndex, setCityIndex] = useState(0);

  useEffect(() => {
    getMyApplication()
      .then((m) => {
        setExisting(m);
        if (m) {
          setForm({
            name: m.name || '',
            contactName: m.contactName || '',
            contactPhone: m.contactPhone || '',
            region: m.region || '',
            regionId: m.regionId || '',
            category: m.category || '',
            intro: m.intro || '',
            licenseUrl: m.licenseUrl || '',
            foodLicenseUrl: m.foodLicenseUrl || '',
            photos: m.photos || [],
          });
        }
      })
      .catch(() => {});
    getRegions()
      .then((list) => {
        const ps = list || [];
        setProvinces(ps);
        if (ps.length) {
          const p = ps[0];
          const c = p.cities?.[0];
          if (c) {
            setForm((f) =>
              f.regionId ? f : { ...f, region: `${p.province}${c.city}`, regionId: c._id },
            );
          }
        }
      })
      .catch(() => {});
  }, []);

  // 回显已选地区
  useEffect(() => {
    if (!provinces.length || !existing?.regionId) return;
    for (let i = 0; i < provinces.length; i++) {
      const ci = provinces[i].cities.findIndex((c) => c._id === existing.regionId);
      if (ci >= 0) {
        setProvinceIndex(i);
        setCityIndex(ci);
        break;
      }
    }
  }, [provinces, existing]);

  type TextField = 'name' | 'contactName' | 'contactPhone' | 'category' | 'intro';
  const setField = (key: TextField) => (e: any) => setForm({ ...form, [key]: e.detail.value });

  const provinceNames = provinces.map((p) => p.province);
  const cities = provinces[provinceIndex]?.cities || [];
  const cityNames = cities.map((c) => c.city);

  const onProvinceChange = (e: any) => {
    const idx = Number(e.detail.value);
    setProvinceIndex(idx);
    setCityIndex(0);
    const p = provinces[idx];
    const c = p?.cities?.[0];
    setForm((f) => ({
      ...f,
      region: c ? `${p.province}${c.city}` : p.province,
      regionId: c?._id || '',
    }));
  };

  const onCityChange = (e: any) => {
    const idx = Number(e.detail.value);
    setCityIndex(idx);
    const p = provinces[provinceIndex];
    const c = cities[idx];
    setForm((f) => ({ ...f, region: c ? `${p.province}${c.city}` : '', regionId: c?._id || '' }));
  };

  const upload = async (key: 'licenseUrl' | 'foodLicenseUrl') => {
    try {
      const paths = await chooseImage(1);
      if (!paths.length) return;
      const url = await uploadImage(paths[0]);
      setForm({ ...form, [key]: url });
    } catch {}
  };

  const uploadPhotos = async () => {
    try {
      const paths = await chooseImage(3);
      const urls: string[] = [];
      for (const p of paths) urls.push(await uploadImage(p));
      setForm({ ...form, photos: [...form.photos, ...urls] });
    } catch {}
  };

  const submit = async () => {
    if (!form.name || !form.contactName || !form.contactPhone) {
      Taro.showToast({ title: '请填写商家名称、联系人、电话', icon: 'none' });
      return;
    }
    if (!form.regionId) {
      Taro.showToast({ title: '请选择所在地区', icon: 'none' });
      return;
    }
    setSubmitting(true);
    try {
      const m = await applyMerchant(form);
      setExisting(m);
      Taro.showToast({ title: '提交成功,等待审核', icon: 'success' });
    } catch {
      // 错误已在 request 中提示
    } finally {
      setSubmitting(false);
    }
  };

  // 审核中
  if (existing && existing.status === 'pending') {
    return (
      <View className="page-apply">
        <View className="apply-status">
          <Text className="apply-status__icon">⏳</Text>
          <Text className="apply-status__title">入驻申请审核中</Text>
          <Text className="apply-status__hint">我们正在审核你提交的资质,请耐心等待</Text>
        </View>
      </View>
    );
  }

  // 已通过
  if (existing && existing.status === 'approved') {
    return (
      <View className="page-apply">
        <View className="apply-status">
          <Text className="apply-status__icon">✅</Text>
          <Text className="apply-status__title">已通过认证</Text>
          <Text className="apply-status__hint">你已成为认证商家,去商家后台上架商品吧</Text>
          <View
            className="btn-primary apply-status__btn"
            onClick={() => Taro.redirectTo({ url: '/pages/merchant/index' })}
          >
            进入商家后台
          </View>
        </View>
      </View>
    );
  }

  return (
    <View className="page-apply">
      <View className="card">
        <Text className="block-title">商家信息</Text>
        <Input
          className="input"
          placeholder="商家/作坊名称 *"
          value={form.name}
          onInput={setField('name')}
        />
        <Input
          className="input"
          placeholder="联系人 *"
          value={form.contactName}
          onInput={setField('contactName')}
        />
        <Input
          className="input"
          placeholder="联系电话 *"
          type="number"
          value={form.contactPhone}
          onInput={setField('contactPhone')}
        />
        <Text className="upload-label">所在地区(决定你的商品出现在哪个名录)</Text>
        <View className="picker-row">
          <Picker mode="selector" range={provinceNames} value={provinceIndex} onChange={onProvinceChange}>
            <View className="picker">{provinceNames[provinceIndex] || '选择省份'}</View>
          </Picker>
          <Picker mode="selector" range={cityNames} value={cityIndex} onChange={onCityChange}>
            <View className="picker">{cityNames[cityIndex] || '选择城市'}</View>
          </Picker>
        </View>
        <Input
          className="input"
          placeholder="主营品类(如:羊肉泡馍)"
          value={form.category}
          onInput={setField('category')}
        />
        <Textarea
          className="textarea"
          placeholder="商家介绍 / 品牌故事"
          value={form.intro}
          onInput={setField('intro')}
        />
      </View>

      <View className="card">
        <Text className="block-title">资质材料</Text>
        <View className="upload-row">
          <Text className="upload-label">营业执照</Text>
          {form.licenseUrl ? (
            <Image
              className="upload-img"
              src={form.licenseUrl}
              mode="aspectFill"
              onClick={() => upload('licenseUrl')}
            />
          ) : (
            <View className="upload-btn" onClick={() => upload('licenseUrl')}>
              <Text>+ 上传</Text>
            </View>
          )}
        </View>
        <View className="upload-row">
          <Text className="upload-label">食品经营/生产许可证</Text>
          {form.foodLicenseUrl ? (
            <Image
              className="upload-img"
              src={form.foodLicenseUrl}
              mode="aspectFill"
              onClick={() => upload('foodLicenseUrl')}
            />
          ) : (
            <View className="upload-btn" onClick={() => upload('foodLicenseUrl')}>
              <Text>+ 上传</Text>
            </View>
          )}
        </View>
        <View className="upload-row">
          <Text className="upload-label">门头/生产环境照片</Text>
        </View>
        <View className="photo-grid">
          {form.photos.map((p, i) => (
            <Image key={i} className="upload-img" src={p} mode="aspectFill" />
          ))}
          {form.photos.length < 3 && (
            <View className="upload-btn" onClick={uploadPhotos}>
              <Text>+ 上传</Text>
            </View>
          )}
        </View>
      </View>

      <View className="submit-wrap">
        <View className="btn-primary" onClick={submit}>
          {submitting ? '提交中...' : '提交入驻申请'}
        </View>
      </View>
    </View>
  );
}
