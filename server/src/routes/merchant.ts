import { Router } from 'express'
import { auth, requireRole } from '../middlewares/auth'
import Product from '../models/Product'
import Order from '../models/Order'

const router = Router()

router.use(auth, requireRole('merchant'))

// GET /api/merchant/products —— 商家自己的商品
router.get('/products', async (req, res, next) => {
  try {
    const mid = req.user!.merchantId
    if (!mid) return res.status(400).json({ message: '尚未关联商家' })
    const products = await Product.find({ merchantId: mid }).sort('-createdAt')
    res.json(products)
  } catch (e) {
    next(e)
  }
})

// POST /api/merchant/products —— 商家新建商品(默认上架)
router.post('/products', async (req, res, next) => {
  try {
    const mid = req.user!.merchantId
    if (!mid) return res.status(400).json({ message: '尚未关联商家' })
    const product = await Product.create({ ...req.body, merchantId: mid, status: 'on' })
    res.json(product)
  } catch (e) {
    next(e)
  }
})

// PUT /api/merchant/products/:id —— 商家编辑商品
router.put('/products/:id', async (req, res, next) => {
  try {
    const mid = req.user!.merchantId
    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, merchantId: mid },
      req.body,
      { new: true },
    )
    if (!product) return res.status(404).json({ message: '商品不存在' })
    res.json(product)
  } catch (e) {
    next(e)
  }
})

// POST /api/merchant/products/:id/status —— 上/下架
router.post('/products/:id/status', async (req, res, next) => {
  try {
    const mid = req.user!.merchantId
    const { status } = req.body
    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, merchantId: mid },
      { status },
      { new: true },
    )
    if (!product) return res.status(404).json({ message: '商品不存在' })
    res.json(product)
  } catch (e) {
    next(e)
  }
})

// GET /api/merchant/orders —— 商家自己的订单
router.get('/orders', async (req, res, next) => {
  try {
    const mid = req.user!.merchantId
    if (!mid) return res.status(400).json({ message: '尚未关联商家' })
    const orders = await Order.find({ merchantIds: mid }).sort('-createdAt')
    res.json(orders)
  } catch (e) {
    next(e)
  }
})

export default router
