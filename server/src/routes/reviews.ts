import { Router } from 'express'
import { auth } from '../middlewares/auth'
import Review from '../models/Review'
import Order from '../models/Order'
import Product from '../models/Product'
import Merchant from '../models/Merchant'
import { parsePage, toPage } from '../utils/paginate'

const router = Router()

// GET /api/reviews?merchantId=&page=&pageSize= —— 某商家评价列表(公开)
router.get('/', async (req, res, next) => {
  try {
    const { merchantId } = req.query
    const { page, pageSize, skip, limit } = parsePage(req.query)
    const filter: any = {}
    if (merchantId) filter.merchantId = merchantId
    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .populate('userId', 'nickname')
        .populate('productId', 'name')
        .sort('-createdAt')
        .skip(skip)
        .limit(limit),
      Review.countDocuments(filter),
    ])
    res.json(toPage(reviews, total, page, pageSize))
  } catch (e) {
    next(e)
  }
})

// POST /api/reviews —— 提交评价(登录,订单完成后)
router.post('/', auth, async (req, res, next) => {
  try {
    const { orderId, reviews, anonymous } = req.body
    if (!orderId || !reviews || !reviews.length) {
      return res.status(400).json({ message: '缺少评价内容' })
    }
    const order = await Order.findById(orderId)
    if (!order || String(order.userId) !== req.user!.id) {
      return res.status(404).json({ message: '订单不存在' })
    }
    if (order.status !== 'completed') {
      return res.status(400).json({ message: '确认收货后才能评价' })
    }
    const existed = await Review.findOne({ orderId: order._id })
    if (existed) return res.status(400).json({ message: '该订单已评价过' })

    const created: any[] = []
    for (const r of reviews) {
      const product = await Product.findById(r.productId)
      if (!product) continue
      const review = await Review.create({
        orderId: order._id,
        productId: product._id,
        merchantId: product.merchantId,
        userId: req.user!.id,
        rating: Math.min(5, Math.max(1, Number(r.rating) || 5)),
        content: r.content || '',
        images: Array.isArray(r.images) ? r.images.slice(0, 6) : [],
        anonymous: !!anonymous,
      })
      created.push(review)
    }

    // 重算涉及商家的平均评分
    const merchantIds = Array.from(new Set(created.map((c) => String(c.merchantId))))
    for (const mid of merchantIds) {
      const list = await Review.find({ merchantId: mid })
      const avg = list.length ? list.reduce((s, x) => s + x.rating, 0) / list.length : 0
      await Merchant.updateOne(
        { _id: mid },
        { rating: Math.round(avg * 10) / 10, ratingCount: list.length },
      )
    }

    res.json(created)
  } catch (e) {
    next(e)
  }
})

export default router
