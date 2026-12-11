import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { config } from '../config'
import User from '../models/User'
import type { Role } from '../types'

export function auth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: '未登录' })
  }
  const token = header.slice(7)
  let payload: { id: string; openid: string; role: Role }
  try {
    payload = jwt.verify(token, config.jwtSecret) as { id: string; openid: string; role: Role }
  } catch {
    return res.status(401).json({ message: '登录已过期' })
  }
  // 每次从数据库取最新角色/商家,审核通过后即时生效,无需重新登录
  User.findById(payload.id)
    .then((u) => {
      if (!u) return res.status(401).json({ message: '用户不存在' })
      req.user = {
        id: String(u._id),
        openid: u.openid,
        role: u.role,
        merchantId: u.merchantId ? String(u.merchantId) : undefined,
      }
      next()
    })
    .catch(next)
}

export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: '无权限' })
    }
    next()
  }
}
