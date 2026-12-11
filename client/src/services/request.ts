import Taro from '@tarojs/taro';
import { BASE_URL } from '../config';

export { BASE_URL };

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  data?: any;
  needAuth?: boolean;
}

export async function request<T = any>(url: string, options: RequestOptions = {}): Promise<T> {
  const token = Taro.getStorageSync('token') || '';
  try {
    const res = await Taro.request({
      url: `${BASE_URL}${url}`,
      method: options.method || 'GET',
      data: options.data,
      header: {
        'Content-Type': 'application/json',
        ...(options.needAuth !== false && token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (res.statusCode >= 200 && res.statusCode < 300) {
      return res.data as T;
    }

    const msg = (res.data as any)?.message || `请求失败(${res.statusCode})`;
    throw new Error(msg);
  } catch (err: any) {
    const msg = err?.message || '网络错误';
    Taro.showToast({ title: msg, icon: 'none' });
    throw err;
  }
}
