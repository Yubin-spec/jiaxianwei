import fs from 'fs'
import { config } from '../config'

/**
 * 图片上传到腾讯云 COS(可选)。
 * 启用前需:1) npm i cos-nodejs-sdk-v5;2) .env 配置 COS_* 并设 COS_ENABLED=true。
 * 未启用或上传失败时返回 null,调用方回退本地 URL。
 */
export async function uploadToCos(localPath: string, filename: string): Promise<string | null> {
  if (!config.cos.enabled) return null
  try {
    // @ts-ignore cos-nodejs-sdk-v5 为可选依赖,启用 COS 时才需安装
    const COS = require('cos-nodejs-sdk-v5')
    const cos = new COS({
      SecretId: config.cos.secretId,
      SecretKey: config.cos.secretKey,
    })
    const key = `uploads/${filename}`
    const url = await new Promise<string>((resolve, reject) => {
      cos.putObject(
        {
          Bucket: config.cos.bucket,
          Region: config.cos.region,
          Key: key,
          Body: fs.createReadStream(localPath),
        },
        (err: any, _data: any) => {
          if (err) return reject(err)
          resolve(`https://${config.cos.bucket}.cos.${config.cos.region}.myqcloud.com/${key}`)
        },
      )
    })
    return url
  } catch (e) {
    console.warn('[cos] upload failed, fallback to local:', e)
    return null
  }
}
