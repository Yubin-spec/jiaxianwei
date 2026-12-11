import Taro from '@tarojs/taro';
import type { Address } from '../types';

// 微信登录,返回 code
export const wxLogin = async (): Promise<string> => {
  const { code } = await Taro.login();
  return code;
};

// 选择图片
export const chooseImage = async (count = 1): Promise<string[]> => {
  const res = await Taro.chooseImage({
    count,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
  });
  return res.tempFilePaths;
};

// 预览图片
export const previewImage = (urls: string[], current?: string) => {
  if (!urls.length) return;
  Taro.previewImage({ urls, current: current || urls[0] });
};

// 微信收货地址授权(用户取消/未授权返回 null)
export const chooseAddress = async (): Promise<Address | null> => {
  try {
    const res: any = await Taro.chooseAddress();
    return {
      name: res.userName,
      phone: res.telNumber,
      province: res.provinceName,
      city: res.cityName,
      district: res.countyName,
      detail: res.detailInfo,
    };
  } catch {
    return null;
  }
};
