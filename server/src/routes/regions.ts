import { Router } from 'express'
import Region from '../models/Region'
import Merchant from '../models/Merchant'
import Product from '../models/Product'

const router = Router()

const PROVINCE_EMOJI: Record<string, string> = {
  甘肃: '🍜',
  陕西: '🍜',
  四川: '🍲',
  湖南: '🌶️',
  广东: '🍤',
  浙江: '🍲',
  江苏: '🦀',
  山东: '🥟',
}

// GET /api/regions —— 省市目录(省 → 市,按拼音排序)
router.get('/', async (_req, res, next) => {
  try {
    const regions = await Region.find().sort('pinyin')
    const map = new Map<string, any[]>()
    for (const r of regions) {
      if (!map.has(r.province)) map.set(r.province, [])
      map.get(r.province)!.push({
        _id: r._id,
        city: r.city,
        letter: r.letter,
        emoji: r.emoji,
      })
    }
    const provinces = Array.from(map.entries()).map(([province, cities]) => ({
      province,
      emoji: PROVINCE_EMOJI[province] || '🍲',
      cities,
    }))
    provinces.sort((a, b) => a.province.localeCompare(b.province, 'zh-Hans-CN'))
    res.json(provinces)
  } catch (e) {
    next(e)
  }
})

// GET /api/regions/:id/products —— 某地区(市/县)的商品
router.get('/:id/products', async (req, res, next) => {
  try {
    const region = await Region.findById(req.params.id)
    if (!region) return res.status(404).json({ message: '地区不存在' })
    const merchants = await Merchant.find({ regionId: region._id, status: 'approved' })
    const merchantIds = merchants.map((m) => m._id)
    const products = await Product.find({ merchantId: { $in: merchantIds }, status: 'on' })
      .populate('merchantId', 'name region')
      .sort('-createdAt')
    res.json({ region, products })
  } catch (e) {
    next(e)
  }
})

export default router
