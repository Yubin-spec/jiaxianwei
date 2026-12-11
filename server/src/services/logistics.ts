import { config } from '../config'

export interface TraceNode {
  time: string
  status: string
  desc: string
}

/**
 * 查询物流轨迹。
 * - mock 模式:返回模拟轨迹节点,用于开发阶段跑通展示。
 * - real 模式:对接第三方物流接口(顺丰丰桥 / 快递100 / 菜鸟等),需申请账号后补齐。
 */
export async function queryTrace(trackingNo: string, company: string): Promise<TraceNode[]> {
  if (!trackingNo) return []
  if (config.logistics.mode === 'mock') {
    const now = Date.now()
    const fmt = (t: number) =>
      new Date(t).toLocaleString('zh-CN', { hour12: false })
    return [
      { time: fmt(now), status: '派送中', desc: `${company}快递员正在为您派送,请保持电话畅通` },
      { time: fmt(now - 3600e3), status: '运输中', desc: '快件已到达【目的地城市】转运中心' },
      { time: fmt(now - 8 * 3600e3), status: '运输中', desc: '快件已从【始发地】发出,运往下一站' },
      { time: fmt(now - 24 * 3600e3), status: '已揽收', desc: `${company}已收取快件` },
    ]
  }
  // real 模式:示例(顺丰丰桥)
  // 1) 用 customerCode + checkWord 生成 MD5 签名
  // 2) POST https://bsp-oisp.sf-express.com/bsp-oisp/sfexpressService 查询路由
  // 3) 解析 routeResps 生成 TraceNode 数组
  throw new Error('真实物流接口待对接(需申请快递平台账号)')
}
