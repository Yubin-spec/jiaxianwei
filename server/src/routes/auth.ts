import { Router } from 'express'
import jwt from 'jsonwebtoken'
import { config } from '../config'
import { code2session } from '../services/wechat'
import User from '../models/User'

const router = Router()

// POST /api/auth/login  { code }
router.post('/login', async (req, res, next) => {
  try {
    const { code } = req.body
    if (!code) return res.status(400).json({ message: '缺少 code' })

    const { openid } = await code2session(code)
    // 打印 openid,方便首次测试时填到 .env 的 ADMIN_OPENIDS 设为管理员
    console.log(`[auth] 登录 openid = ${openid}`)

    let user = await User.findOne({ openid })
    const isAdmin = config.adminOpenIds.includes(openid)

    if (!user) {
      user = await User.create({ openid, role: isAdmin ? 'admin' : 'user' })
    } else if (isAdmin && user.role !== 'admin') {
      user.role = 'admin'
      await user.save()
    }

    const token = jwt.sign(
      { id: user._id, openid, role: user.role },
      config.jwtSecret,
      { expiresIn: '30d' },
    )

    res.json({
      token,
      user: {
        id: user._id,
        role: user.role,
        nickname: user.nickname,
        avatar: user.avatar,
        phone: user.phone,
        merchantId: user.merchantId,
      },
    })
  } catch (e) {
    next(e)
  }
})

export default router
