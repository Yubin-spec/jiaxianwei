// 运费规则(与后端 config.freight 保持一致)
export const FREE_FREIGHT_THRESHOLD = 9900; // 满 99 元包邮(分)

export interface FreightItem {
  merchantId?: string;
  price: number;
  freight: number;
  qty: number;
}

// 按商家分组:同商家多件合并(取最高基础运费),单商家满额包邮
export const calcFreight = (items: FreightItem[]): number => {
  const amountMap = new Map<string, number>();
  const freightMap = new Map<string, number>();
  for (const it of items) {
    const mid = it.merchantId || '_default';
    amountMap.set(mid, (amountMap.get(mid) || 0) + it.price * it.qty);
    freightMap.set(mid, Math.max(freightMap.get(mid) || 0, it.freight));
  }
  let freight = 0;
  for (const [mid, amt] of amountMap) {
    if (amt >= FREE_FREIGHT_THRESHOLD) continue; // 满额包邮
    freight += freightMap.get(mid) || 0;
  }
  return freight;
};
