import { Router } from 'express'
import { auth } from '../middlewares/auth'
import User from '../models/User'

const router = Router()

router.use(auth)

// GET /api/user/addresses —— 地址列表
router.get('/addresses', async (req, res, next) => {
  try {
    const user = await User.findById(req.user!.id)
    res.json(user?.addresses || [])
  } catch (e) {
    next(e)
  }
})

// POST /api/user/addresses —— 新增地址(首个自动设为默认)
router.post('/addresses', async (req, res, next) => {
  try {
    const user = await User.findById(req.user!.id)
    if (!user) return res.status(404).json({ message: '用户不存在' })
    const isDefault = req.body.isDefault || user.addresses.length === 0
    if (isDefault) {
      user.addresses.forEach((a) => {
        a.isDefault = false
      })
    }
    user.addresses.push({ ...req.body, isDefault })
    await user.save()
    res.json(user.addresses)
  } catch (e) {
    next(e)
  }
})

// PUT /api/user/addresses/:id —— 更新地址
router.put('/addresses/:id', async (req, res, next) => {
  try {
    const user = await User.findById(req.user!.id)
    if (!user) return res.status(404).json({ message: '用户不存在' })
    const addr = user.addresses.find((a) => String(a._id) === req.params.id)
    if (!addr) return res.status(404).json({ message: '地址不存在' })
    Object.assign(addr, req.body)
    user.markModified('addresses')
    await user.save()
    res.json(user.addresses)
  } catch (e) {
    next(e)
  }
})

// POST /api/user/addresses/:id/default —— 设为默认
router.post('/addresses/:id/default', async (req, res, next) => {
  try {
    const user = await User.findById(req.user!.id)
    if (!user) return res.status(404).json({ message: '用户不存在' })
    const found = user.addresses.find((a) => String(a._id) === req.params.id)
    if (!found) return res.status(404).json({ message: '地址不存在' })
    user.addresses.forEach((a) => {
      a.isDefault = String(a._id) === req.params.id
    })
    user.markModified('addresses')
    await user.save()
    res.json(user.addresses)
  } catch (e) {
    next(e)
  }
})

// DELETE /api/user/addresses/:id —— 删除地址
router.delete('/addresses/:id', async (req, res, next) => {
  try {
    const user = await User.findById(req.user!.id)
    if (!user) return res.status(404).json({ message: '用户不存在' })
    user.addresses.pull(req.params.id)
    await user.save()
    res.json(user.addresses)
  } catch (e) {
    next(e)
  }
})

export default router
