export type Role = 'user' | 'merchant' | 'admin'

export interface PageResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
}

export interface UserInfo {
  id: string
  role: Role
  nickname?: string
  avatar?: string
  phone?: string
  merchantId?: string
}

export interface Merchant {
  _id: string
  name: string
  contactName?: string
  contactPhone?: string
  region?: string
  regionId?: string
  category?: string
  intro?: string
  rating?: number
  ratingCount?: number
  licenseUrl?: string
  foodLicenseUrl?: string
  photos?: string[]
  status: 'pending' | 'approved' | 'rejected'
  reviewNote?: string
  ownerId?: string
}

export interface Region {
  _id: string
  province: string
  city: string
  pinyin: string
  letter: string
  emoji?: string
}

export interface CityBrief {
  _id: string
  city: string
  letter: string
  emoji?: string
}

export interface Province {
  province: string
  emoji?: string
  cities: CityBrief[]
}

export interface Product {
  _id: string
  merchantId: string | Merchant
  name: string
  subtitle?: string
  description?: string
  images?: string[]
  price: number // 单位:分
  originalPrice?: number
  stock: number
  shippingType: 'cold' | 'normal'
  freight: number
  cookGuide?: string
  qcReportUrl?: string
  traceInfo?: string
  status: 'draft' | 'on' | 'off'
  sales: number
}

export interface OrderItem {
  productId: string
  name: string
  image?: string
  price: number
  qty: number
}

export interface Address {
  _id?: string
  name?: string
  phone?: string
  province?: string
  city?: string
  district?: string
  detail?: string
  isDefault?: boolean
}

export interface Order {
  _id: string
  orderNo: string
  userId: string
  items: OrderItem[]
  totalAmount: number
  freight: number
  payAmount: number
  payStatus: 'unpaid' | 'paid'
  status: 'pending' | 'paid' | 'shipped' | 'completed' | 'cancelled'
  address?: Address
  remark?: string
  trackingNo?: string
  trackingCompany?: string
  refundStatus?: 'none' | 'applied' | 'approved' | 'rejected' | 'refunded'
  refundReason?: string
  refundNote?: string
  createdAt: string
  updatedAt: string
}

export interface TraceNode {
  time: string
  status: string
  desc: string
}

export interface Review {
  _id: string
  orderId: string
  productId: string | { _id: string; name: string }
  merchantId: string
  userId: string | { _id: string; nickname?: string }
  rating: number
  content?: string
  images?: string[]
  anonymous?: boolean
  createdAt: string
}
