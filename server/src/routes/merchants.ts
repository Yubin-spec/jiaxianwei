import { Router } from 'express'
import { auth } from '../middlewares/auth'
import Merchant from '../models/Merchant'
import User from '../models/User'
import Product from '../models/Product'

const router = Router()

// GET /api/merchants —— 已认证商家列表
router.get('/', async (_req, res, next) => {
  try {
    const merchants = await Merchant.find({ status: 'approved' })
    res.json(merchants)
  } catch (e) {
    next(e)
  }
})

// GET /api/merchants/:id —— 商家详情
router.get('/:id', async (req, res, next) => {
  try {
    const merchant = await Merchant.findById(req.params.id)
    if (!merchant) return res.status(404).json({ message: '商家不存在' })
    res.json(merchant)
  } catch (e) {
    next(e)
  }
})

// GET /api/merchants/:id/products —— 商家主页(商家信息 + 上架商品)
router.get('/:id/products', async (req, res, next) => {
  try {
    const merchant = await Merchant.findById(req.params.id)
    if (!merchant) return res.status(404).json({ message: '商家不存在' })
    const products = await Product.find({ merchantId: merchant._id, status: 'on' }).sort(
      '-createdAt',
    )
    res.json({ merchant, products })
  } catch (e) {
    next(e)
  }
})

// POST /api/merchants/apply —— 商家入驻申请(登录用户)
router.post('/apply', auth, async (req, res, next) => {
  try {
    const {
      name,
      contactName,
      contactPhone,
      region,
      regionId,
      category,
      intro,
      licenseUrl,
      foodLicenseUrl,
      photos,
    } = req.body

    if (!name || !contactName || !contactPhone) {
      return res.status(400).json({ message: '请填写商家名称、联系人、联系电话' })
    }

    // 已有申请则更新,否则新建
    let merchant = await Merchant.findOne({ ownerId: req.user!.id })
    const data = {
      name,
      contactName,
      contactPhone,
      region,
      regionId,
      category,
      intro,
      licenseUrl,
      foodLicenseUrl,
      photos: photos || [],
      status: 'pending',
      reviewNote: '',
    }
    if (merchant) {
      Object.assign(merchant, data)
      await merchant.save()
    } else {
      merchant = await Merchant.create({ ...data, ownerId: req.user!.id })
    }

    res.json(merchant)
  } catch (e) {
    next(e)
  }
})

// GET /api/merchants/apply/mine —— 当前用户自己的入驻申请
router.get('/apply/mine', auth, async (req, res, next) => {
  try {
    const merchant = await Merchant.findOne({ ownerId: req.user!.id })
    res.json(merchant)
  } catch (e) {
    next(e)
  }
})

export default router
