// 分 → 元
export const fen2yuan = (fen?: number) => ((fen || 0) / 100).toFixed(2);

export const ORDER_STATUS_TEXT: Record<string, string> = {
  pending: '待支付',
  paid: '待发货',
  shipped: '已发货',
  completed: '已完成',
  cancelled: '已取消',
};

export const REFUND_STATUS_TEXT: Record<string, string> = {
  none: '',
  applied: '退款申请中',
  approved: '已同意退款',
  rejected: '退款被拒绝',
  refunded: '已退款',
};

export const MERCHANT_STATUS_TEXT: Record<string, string> = {
  pending: '审核中',
  approved: '已通过',
  rejected: '已驳回',
};

export const SHIPPING_TYPE_TEXT: Record<string, string> = {
  cold: '冷链配送',
  normal: '常温配送',
};

// 根据商品名返回一个代表食物的 emoji,用作占位图
export const getFoodEmoji = (name = ''): string => {
  if (/泡馍|羊肉|牛肉面|拉面|面/.test(name)) return '🍜';
  if (/烧鸡|鸡|鸭/.test(name)) return '🍗';
  if (/锅盔|馍|饼|糕点/.test(name)) return '🫓';
  if (/火锅|串串/.test(name)) return '🍲';
  if (/辣|剁椒|辣椒/.test(name)) return '🌶️';
  if (/虾|蟹|海鲜/.test(name)) return '🍤';
  if (/腊肉|香肠|猪肉/.test(name)) return '🥓';
  if (/茶|点心|糕/.test(name)) return '🍡';
  return '🍲';
};
