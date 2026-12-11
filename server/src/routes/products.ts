import { Router } from 'express'
import Product from '../models/Product'
import Merchant from '../models/Merchant'
import { parsePage, toPage } from '../utils/paginate'

const router = Router()

// GET /api/products?keyword=&page=&pageSize= —— 已上架商品列表(支持关键词搜索:商品名/简介/商家名/地区)
router.get('/', async (req, res, next) => {
  try {
    const { keyword } = req.query
    const { page, pageSize, skip, limit } = parsePage(req.query)
    const filter: any = { status: 'on' }
    if (keyword && String(keyword).trim()) {
      const kw = String(keyword).trim()
      // 匹配商家名或所在地区,进而命中其商品
      const merchants = await Merchant.find({
        $or: [
          { name: new RegExp(kw, 'i') },
          { region: new RegExp(kw, 'i') },
        ],
      }).select('_id')
      const merchantIds = merchants.map((m) => m._id)
      filter.$or = [
        { name: new RegExp(kw, 'i') },
        { subtitle: new RegExp(kw, 'i') },
        { description: new RegExp(kw, 'i') },
      ]
      if (merchantIds.length) filter.$or.push({ merchantId: { $in: merchantIds } })
    }
    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('merchantId', 'name region')
        .sort('-createdAt')
        .skip(skip)
        .limit(limit),
      Product.countDocuments(filter),
    ])
    res.json(toPage(products, total, page, pageSize))
  } catch (e) {
    next(e)
  }
})

// GET /api/products/:id —— 商品详情
router.get('/:id', async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate(
      'merchantId',
      'name region intro rating ratingCount',
    )
    if (!product) return res.status(404).json({ message: '商品不存在' })
    res.json(product)
  } catch (e) {
    next(e)
  }
})

export default router
