import { Router } from 'express'
import { auth, requireRole } from '../middlewares/auth'
import Merchant from '../models/Merchant'
import Product from '../models/Product'
import Order from '../models/Order'
import User from '../models/User'

const router = Router()

router.use(auth, requireRole('admin'))

// GET /api/admin/applications —— 入驻申请列表 ?status=pending|approved|rejected
router.get('/applications', async (req, res, next) => {
  try {
    const filter: any = {}
    if (req.query.status) filter.status = req.query.status
    const list = await Merchant.find(filter).sort('-createdAt')
    res.json(list)
  } catch (e) {
    next(e)
  }
})

// POST /api/admin/merchants/:id/review —— 审核 { approve, note }
router.post('/merchants/:id/review', async (req, res, next) => {
  try {
    const merchant = await Merchant.findById(req.params.id)
    if (!merchant) return res.status(404).json({ message: '商家不存在' })

    const { approve, note } = req.body
    merchant.status = approve ? 'approved' : 'rejected'
    merchant.reviewNote = note || ''
    merchant.reviewedAt = new Date()
    await merchant.save()

    // 通过后把 owner 升级为 merchant 角色
    if (approve && merchant.ownerId) {
      await User.updateOne(
        { _id: merchant.ownerId },
        { role: 'merchant', merchantId: merchant._id },
      )
    }

    res.json(merchant)
  } catch (e) {
    next(e)
  }
})

// GET /api/admin/merchants —— 所有商家
router.get('/merchants', async (_req, res, next) => {
  try {
    res.json(await Merchant.find().sort('-createdAt'))
  } catch (e) {
    next(e)
  }
})

// GET /api/admin/products —— 所有商品(含未上架)
router.get('/products', async (_req, res, next) => {
  try {
    const list = await Product.find().populate('merchantId', 'name').sort('-createdAt')
    res.json(list)
  } catch (e) {
    next(e)
  }
})

// POST /api/admin/products —— 新建商品
router.post('/products', async (req, res, next) => {
  try {
    const product = await Product.create(req.body)
    res.json(product)
  } catch (e) {
    next(e)
  }
})

// PUT /api/admin/products/:id —— 更新商品
router.put('/products/:id', async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true })
    if (!product) return res.status(404).json({ message: '商品不存在' })
    res.json(product)
  } catch (e) {
    next(e)
  }
})

// POST /api/admin/products/:id/status —— 上/下架 { status: on|off|draft }
router.post('/products/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true },
    )
    if (!product) return res.status(404).json({ message: '商品不存在' })
    res.json(product)
  } catch (e) {
    next(e)
  }
})

// GET /api/admin/orders —— 所有订单 ?status=
router.get('/orders', async (req, res, next) => {
  try {
    const filter: any = {}
    if (req.query.status) filter.status = req.query.status
    const orders = await Order.find(filter).sort('-createdAt')
    res.json(orders)
  } catch (e) {
    next(e)
  }
})

export default router
