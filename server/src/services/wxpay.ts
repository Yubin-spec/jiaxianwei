import crypto from 'crypto'
import { config } from '../config'

/**
 * 微信支付 JSAPI 统一下单。
 * - mock 模式:返回假 prepay_id,用于开发阶段跑通「下单→支付→发货→收货」全流程。
 * - real 模式:调用微信支付 API v3,需企业/个体户主体 + 商户号 + 商户证书。
 */
export async function createJsapiOrder(params: {
  orderNo: string
  description: string
  amount: number // 单位:分
  openid: string
}) {
  if (config.wxpay.mode === 'mock') {
    return { prepayId: 'mock_prepay_' + params.orderNo }
  }

  const body = JSON.stringify({
    appid: config.wechat.appId,
    mchid: config.wxpay.mchId,
    description: params.description,
    out_trade_no: params.orderNo,
    notify_url: config.wxpay.notifyUrl,
    amount: { total: params.amount, currency: 'CNY' },
    payer: { openid: params.openid },
  })
  const url = 'https://api.mch.weixin.qq.com/v3/pay/transactions/jsapi'
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      ...wxpayAuthHeaders('POST', url, body),
      'Content-Type': 'application/json',
    },
    body,
  })
  const data = (await resp.json()) as any
  if (data.code) {
    throw new Error(data.message || '微信下单失败')
  }
  return { prepayId: data.prepay_id }
}

/** 生成小程序端 wx.requestPayment 所需参数 */
export function buildPayParams(prepayId: string) {
  if (config.wxpay.mode === 'mock') {
    return {
      appId: config.wechat.appId,
      timeStamp: String(Math.floor(Date.now() / 1000)),
      nonceStr: 'mock',
      package: `prepay_id=${prepayId}`,
      signType: 'RSA',
      paySign: 'mock',
    }
  }
  const timeStamp = String(Math.floor(Date.now() / 1000))
  const nonceStr = crypto.randomBytes(16).toString('hex')
  const packageStr = `prepay_id=${prepayId}`
  const message = `${config.wechat.appId}\n${timeStamp}\n${nonceStr}\n${packageStr}\n`
  const paySign = signWithPrivateKey(message)
  return {
    appId: config.wechat.appId,
    timeStamp,
    nonceStr,
    package: packageStr,
    signType: 'RSA',
    paySign,
  }
}

/** 微信支付 API v3 请求签名头 */
function wxpayAuthHeaders(method: string, url: string, body: string) {
  const nonceStr = crypto.randomBytes(16).toString('hex')
  const timestamp = String(Math.floor(Date.now() / 1000))
  const u = new URL(url)
  const path = u.pathname + u.search
  const message = `${method}\n${path}\n${timestamp}\n${nonceStr}\n${body}\n`
  const signature = signWithPrivateKey(message)
  return {
    Authorization:
      `WECHATPAY2-SHA256-RSA2048 mchid="${config.wxpay.mchId}",` +
      `nonce_str="${nonceStr}",signature="${signature}",` +
      `timestamp="${timestamp}",serial_no="${config.wxpay.serialNo}"`,
  }
}

function signWithPrivateKey(message: string) {
  return crypto.createSign('RSA-SHA256').update(message).sign(config.wxpay.privateKey, 'base64')
}

/** 解密微信支付回调 resource(AES-256-GCM,key 为 APIv3 密钥) */
export function decryptNotifyResource(resource: {
  ciphertext: string
  nonce: string
  associated_data?: string
}) {
  const key = Buffer.from(config.wxpay.apiV3Key, 'utf8')
  const nonce = Buffer.from(resource.nonce, 'utf8')
  const associatedData = Buffer.from(resource.associated_data || '', 'utf8')
  const data = Buffer.from(resource.ciphertext, 'base64')
  const authTag = data.slice(-16)
  const ciphertext = data.slice(0, -16)
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, nonce)
  decipher.setAuthTag(authTag)
  decipher.setAAD(associatedData)
  const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()])
  return JSON.parse(plain.toString('utf8'))
}

/** 验证微信支付回调签名(用平台证书公钥) */
export function verifyNotifySignature(headers: any, body: string): boolean {
  const timestamp = headers['wechatpay-timestamp']
  const nonce = headers['wechatpay-nonce']
  const signature = headers['wechatpay-signature']
  if (!timestamp || !nonce || !signature || !config.wxpay.platformCert) return false
  const message = `${timestamp}\n${nonce}\n${body}\n`
  const verify = crypto.createVerify('RSA-SHA256')
  verify.update(message)
  return verify.verify(config.wxpay.platformCert, signature, 'base64')
}
