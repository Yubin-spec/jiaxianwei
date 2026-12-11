import 'dotenv/config'

export const config = {
  port: Number(process.env.PORT) || 3001,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/hometown-food',
  jwtSecret: process.env.JWT_SECRET || 'hometown-food-dev-secret',

  wechat: {
    appId: process.env.WX_APPID || '',
    appSecret: process.env.WX_APPSECRET || '',
  },

  wxpay: {
    // mock: 模拟支付,开发阶段跑通全流程;real: 真实微信支付
    mode: (process.env.WXPAY_MODE as 'mock' | 'real') || 'mock',
    mchId: process.env.WXPAY_MCHID || '',
    serialNo: process.env.WXPAY_SERIAL_NO || '',
    privateKey: process.env.WXPAY_PRIVATE_KEY || '',
    apiV3Key: process.env.WXPAY_API_V3_KEY || '',
    platformCert: process.env.WXPAY_PLATFORM_CERT || '', // 微信支付平台证书公钥(PEM),用于回调验签
    notifyUrl: process.env.WXPAY_NOTIFY_URL || '',
  },

  // 订阅消息模板 ID(需在微信公众平台「订阅消息」申请);为空则不发送
  wxsubscribe: {
    orderTplId: process.env.WX_TPL_ORDER || '', // 下单成功
    shipTplId: process.env.WX_TPL_SHIP || '', // 发货通知
  },

  // 图片上传到腾讯云 COS(可选);enabled=true 时转存云端,否则存本地 uploads/
  cos: {
    enabled: process.env.COS_ENABLED === 'true',
    secretId: process.env.COS_SECRET_ID || '',
    secretKey: process.env.COS_SECRET_KEY || '',
    bucket: process.env.COS_BUCKET || '',
    region: process.env.COS_REGION || '',
  },

  // 管理员 openid 列表,登录后自动赋予 admin 角色
  adminOpenIds: (process.env.ADMIN_OPENIDS || '').split(',').map((s) => s.trim()).filter(Boolean),

  // 运费规则:同商家合并运费(取最高基础运费),单商家满额包邮
  freight: {
    freeThreshold: Number(process.env.FREIGHT_FREE_THRESHOLD) || 9900, // 满额包邮阈值(分,默认 99 元)
  },

  // 物流轨迹
  logistics: {
    // mock: 返回模拟轨迹;real: 对接第三方物流接口(顺丰丰桥等,需申请账号)
    mode: (process.env.LOGISTICS_MODE as 'mock' | 'real') || 'mock',
  },
}
