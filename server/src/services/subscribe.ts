import { config } from '../config'

// 订阅消息:小程序端 requestSubscribeMessage 授权后,服务端用 access_token 推送
let accessToken = ''
let tokenExpireAt = 0

async function getAccessToken(): Promise<string> {
  if (accessToken && Date.now() < tokenExpireAt) return accessToken
  const url =
    `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential` +
    `&appid=${config.wechat.appId}&secret=${config.wechat.appSecret}`
  const resp = await fetch(url)
  const data = (await resp.json()) as any
  if (data.errcode) throw new Error(`获取 access_token 失败: ${data.errmsg}`)
  accessToken = data.access_token
  tokenExpireAt = Date.now() + (data.expires_in - 300) * 1000
  return accessToken
}

/**
 * 发送订阅消息。
 * 未配置模板 ID 或 appSecret 时静默跳过;发送失败仅记录,不影响主流程。
 * data 字段名(thing1/amount2/... )需按微信模板实际字段调整。
 */
export async function sendSubscribeMessage(params: {
  openid: string
  templateId: string
  page?: string
  data: Record<string, { value: string }>
}) {
  if (!params.templateId || !config.wechat.appSecret || !params.openid) return
  try {
    const token = await getAccessToken()
    await fetch(
      `https://api.weixin.qq.com/cgi-bin/message/subscribe/send?access_token=${token}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          touser: params.openid,
          template_id: params.templateId,
          page: params.page || '',
          data: params.data,
        }),
      },
    )
  } catch (e) {
    console.warn('[subscribe] send failed:', e)
  }
}
