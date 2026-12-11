import { config } from '../config'

export async function code2session(code: string) {
  const url =
    `https://api.weixin.qq.com/sns/jscode2session?appid=${config.wechat.appId}` +
    `&secret=${config.wechat.appSecret}&js_code=${code}&grant_type=authorization_code`
  const resp = await fetch(url)
  const data = (await resp.json()) as any
  if (data.errcode) {
    throw new Error(`微信登录失败: ${data.errmsg}`)
  }
  return { openid: data.openid, sessionKey: data.session_key, unionid: data.unionid }
}
