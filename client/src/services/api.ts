import Taro from '@tarojs/taro';
import { request, BASE_URL } from './request';
import type { UserInfo, Product, Merchant, Order, Region, Province, Address, Review, TraceNode, PageResult } from '../types';

// === 鉴权 ===
export const login = (code: string) =>
  request<{ token: string; user: UserInfo }>('/auth/login', {
    method: 'POST',
    data: { code },
    needAuth: false,
  });

// === 商品 ===
export const getProducts = (keyword?: string, page = 1, pageSize = 20) => {
  const params = [`page=${page}`, `pageSize=${pageSize}`];
  if (keyword) params.push(`keyword=${encodeURIComponent(keyword)}`);
  return request<PageResult<Product>>(`/products?${params.join('&')}`, { needAuth: false });
};
export const getProduct = (id: string) => request<Product>(`/products/${id}`, { needAuth: false });

// === 商家 ===
export const getMerchants = () => request<Merchant[]>('/merchants', { needAuth: false });
export const getMerchantHome = (id: string) =>
  request<{ merchant: Merchant; products: Product[] }>(`/merchants/${id}/products`, {
    needAuth: false,
  });
export const applyMerchant = (data: any) =>
  request<Merchant>('/merchants/apply', { method: 'POST', data });
export const getMyApplication = () => request<Merchant | null>('/merchants/apply/mine');

// === 地区目录 ===
export const getRegions = () => request<Province[]>('/regions', { needAuth: false });
export const getRegionProducts = (id: string) =>
  request<{ region: Region; products: Product[] }>(`/regions/${id}/products`, {
    needAuth: false,
  });

// === 商家后台 ===
export const merchantGetProducts = () => request<Product[]>('/merchant/products');
export const merchantCreateProduct = (data: any) =>
  request<Product>('/merchant/products', { method: 'POST', data });
export const merchantSetProductStatus = (id: string, status: string) =>
  request<Product>(`/merchant/products/${id}/status`, { method: 'POST', data: { status } });
export const merchantGetOrders = () => request<Order[]>('/merchant/orders');

// === 收货地址 ===
export const getAddresses = () => request<Address[]>('/user/addresses');
export const addAddress = (data: Address) =>
  request<Address[]>('/user/addresses', { method: 'POST', data });
export const updateAddress = (id: string, data: Address) =>
  request<Address[]>(`/user/addresses/${id}`, { method: 'PUT', data });
export const setDefaultAddress = (id: string) =>
  request<Address[]>(`/user/addresses/${id}/default`, { method: 'POST' });
export const deleteAddress = (id: string) =>
  request<Address[]>(`/user/addresses/${id}`, { method: 'DELETE' });

// === 订单 ===
export const createOrder = (data: any) => request<Order>('/orders', { method: 'POST', data });
export const getOrders = (status?: string, page = 1, pageSize = 20) => {
  const params = [`page=${page}`, `pageSize=${pageSize}`];
  if (status) params.push(`status=${status}`);
  return request<PageResult<Order>>(`/orders?${params.join('&')}`);
};
export const getOrder = (id: string) => request<Order>(`/orders/${id}`);
export const payOrder = (id: string) =>
  request<{ mock: boolean; order?: Order; payParams?: any }>(`/orders/${id}/pay`, {
    method: 'POST',
  });
export const shipOrder = (id: string, trackingNo: string, trackingCompany = '顺丰') =>
  request<Order>(`/orders/${id}/ship`, { method: 'POST', data: { trackingNo, trackingCompany } });
export const confirmOrder = (id: string) => request<Order>(`/orders/${id}/confirm`, { method: 'POST' });
export const cancelOrder = (id: string) => request<Order>(`/orders/${id}/cancel`, { method: 'POST' });
export const getOrderTrace = (id: string) =>
  request<{ list: TraceNode[] }>(`/orders/${id}/trace`);
export const applyRefund = (id: string, reason: string) =>
  request<Order>(`/orders/${id}/refund`, { method: 'POST', data: { reason } });
export const handleRefund = (id: string, approve: boolean, note?: string) =>
  request<Order>(`/orders/${id}/refund/handle`, { method: 'POST', data: { approve, note } });

// === 管理端 ===
export const getApplications = (status?: string) =>
  request<Merchant[]>(`/admin/applications${status ? `?status=${status}` : ''}`);
export const reviewMerchant = (id: string, approve: boolean, note?: string) =>
  request<Merchant>(`/admin/merchants/${id}/review`, { method: 'POST', data: { approve, note } });
export const adminGetMerchants = () => request<Merchant[]>('/admin/merchants');
export const adminGetProducts = () => request<Product[]>('/admin/products');
export const adminCreateProduct = (data: any) =>
  request<Product>('/admin/products', { method: 'POST', data });
export const adminSetProductStatus = (id: string, status: string) =>
  request<Product>(`/admin/products/${id}/status`, { method: 'POST', data: { status } });
export const adminGetOrders = (status?: string) =>
  request<Order[]>(`/admin/orders${status ? `?status=${status}` : ''}`);

// === 评价 ===
export const getReviews = (merchantId?: string, page = 1, pageSize = 20) => {
  const params = [`page=${page}`, `pageSize=${pageSize}`];
  if (merchantId) params.push(`merchantId=${merchantId}`);
  return request<PageResult<Review>>(`/reviews?${params.join('&')}`, { needAuth: false });
};
export const submitReview = (data: {
  orderId: string;
  reviews: { productId: string; rating: number; content?: string }[];
  anonymous?: boolean;
}) => request<Review[]>('/reviews', { method: 'POST', data });

// === 上传图片 ===
export async function uploadImage(filePath: string): Promise<string> {
  const res = await Taro.uploadFile({
    url: `${BASE_URL}/upload`,
    filePath,
    name: 'file',
    header: { Authorization: `Bearer ${Taro.getStorageSync('token')}` },
  });
  const data = JSON.parse(res.data);
  if (data.url) return data.url;
  throw new Error(data.message || '上传失败');
}
