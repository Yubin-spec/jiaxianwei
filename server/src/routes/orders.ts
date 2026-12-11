import { Router } from 'express'
import { nanoid } from 'nanoid'
import { auth, requireRole } from '../middlewares/auth'
import { config } from '../config'
import { parsePage, toPage } from '../utils/paginate'
import { createJsapiOrder, buildPayParams, decryptNotifyResource, verifyNotifySignature } from '../services/wxpay'
import { sendSubscribeMessage } from '../services/subscribe'
import { queryTrace } from '../services/logistics'
import Order from '../models/Order'
import Product from '../models/Product'
import User from '../models/User'

const router = Router()

// POST /api/orders —— 下单
router.post('/', auth, async (req, res, next) => {
  try {
    const { items, address, remark } = req.body
    if (!items || !items.length || !address) {
      return res.status(400).json({ message: '请选择商品并填写收货地址' })
    }

    const ids = items.map((i: any) => i.productId)
    const products = await Product.find({ _id: { $in: ids }, status: 'on' })

    let totalAmount = 0
    const orderItems: any[] = []
    // 按商家分组计算运费:同商家多件合并(取最高基础运费),单商家满额包邮
    const groupAmount = new Map<string, number>()
    const groupFreight = new Map<string, number>()

    for (const it of items) {
      const p = products.find((x) => String(x._id) === String(it.productId))
      if (!p) return res.status(400).json({ message: '商品不存在或已下架' })
      const qty = Number(it.qty) || 1
      if (p.stock < qty) return res.status(400).json({ message: `${p.name} 库存不足` })
      totalAmount += p.price * qty
      const mid = String(p.merchantId)
      groupAmount.set(mid, (groupAmount.get(mid) || 0) + p.price * qty)
      groupFreight.set(mid, Math.max(groupFreight.get(mid) || 0, p.freight))
      orderItems.push({
        productId: p._id,
        name: p.name,
        image: p.images?.[0],
        price: p.price,
        qty,
      })
    }

    let freight = 0
    for (const [mid, amt] of groupAmount) {
      if (amt >= config.freight.freeThreshold) continue // 满额包邮
      freight += groupFreight.get(mid) || 0
    }

    const merchantIds = Array.from(new Set(products.map((p) => String(p.merchantId))))
    const orderNo = 'HF' + Date.now() + nanoid(4)
    const order = await Order.create({
      orderNo,
      userId: req.user!.id,
      merchantIds,
      items: orderItems,
      totalAmount,
      freight,
      payAmount: totalAmount + freight,
      payType: 'wechat',
      status: 'pending',
      address,
      remark,
    })

    // 原子扣减库存,防止并发超卖:条件更新 stock>=qty 才成功;任一件不足则回滚并取消订单
    const deducted: { productId: any; qty: number }[] = []
    for (const it of orderItems) {
      const result = await Product.updateOne(
        { _id: it.productId, stock: { $gte: it.qty } },
        { $inc: { stock: -it.qty, sales: it.qty } },
      )
      if (result.matchedCount === 0) {
        // 库存不足,回滚已扣减的库存
        for (const d of deducted) {
          await Product.updateOne(
            { _id: d.productId },
            { $inc: { stock: d.qty, sales: -d.qty } },
          )
        }
        await Order.findByIdAndDelete(order._id)
        return res.status(400).json({ message: '商品库存不足,下单失败' })
      }
      deducted.push({ productId: it.productId, qty: it.qty })
    }

    res.json(order)
  } catch (e) {
    next(e)
  }
})

// GET /api/orders?status=&page=&pageSize= —— 我的订单
router.get('/', auth, async (req, res, next) => {
  try {
    const { status } = req.query
    const { page, pageSize, skip, limit } = parsePage(req.query)
    const filter: any = { userId: req.user!.id }
    if (status) filter.status = status
    const [orders, total] = await Promise.all([
      Order.find(filter).sort('-createdAt').skip(skip).limit(limit),
      Order.countDocuments(filter),
    ])
    res.json(toPage(orders, total, page, pageSize))
  } catch (e) {
    next(e)
  }
})

// GET /api/orders/:id —— 订单详情
router.get('/:id', auth, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
    if (!order || String(order.userId) !== req.user!.id) {
      return res.status(404).json({ message: '订单不存在' })
    }
    res.json(order)
  } catch (e) {
    next(e)
  }
})

// GET /api/orders/:id/trace —— 物流轨迹
router.get('/:id/trace', auth, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
    if (!order || String(order.userId) !== req.user!.id) {
      return res.status(404).json({ message: '订单不存在' })
    }
    if (!order.trackingNo) return res.json({ list: [] })
    const list = await queryTrace(order.trackingNo, order.trackingCompany || '顺丰')
    res.json({ list })
  } catch (e) {
    next(e)
  }
})

// POST /api/orders/:id/pay —— 发起支付
router.post('/:id/pay', auth, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
    if (!order || String(order.userId) !== req.user!.id) {
      return res.status(404).json({ message: '订单不存在' })
    }
    if (order.payStatus === 'paid') {
      return res.status(400).json({ message: '订单已支付' })
    }

    const { prepayId } = await createJsapiOrder({
      orderNo: order.orderNo!,
      description: `家乡美食-${order.items?.[0]?.name || '商品'}`,
      amount: order.payAmount!,
      openid: req.user!.openid,
    })

    // mock 模式:直接标记已支付,方便开发跑通流程
    if (config.wxpay.mode === 'mock') {
      order.payStatus = 'paid'
      order.status = 'paid'
      order.paidAt = new Date()
      await order.save()
      sendSubscribeMessage({
        openid: req.user!.openid,
        templateId: config.wxsubscribe.orderTplId,
        page: `pages/order-detail/index?id=${order._id}`,
        data: {
          thing1: { value: order.items?.[0]?.name || '家乡美食' },
          amount2: { value: `¥${((order.payAmount || 0) / 100).toFixed(2)}` },
          character_string3: { value: order.orderNo! },
        },
      })
      return res.json({ mock: true, order })
    }

    res.json({ mock: false, payParams: buildPayParams(prepayId) })
  } catch (e) {
    next(e)
  }
})

// POST /api/orders/pay/notify —— 微信支付回调(真实模式)
router.post('/pay/notify', async (req, res) => {
  try {
    const body = JSON.stringify(req.body)
    // 验签(未配置平台证书时跳过,便于本地联调)
    if (config.wxpay.platformCert && !verifyNotifySignature(req.headers, body)) {
      return res.status(401).json({ code: 'FAIL', message: '验签失败' })
    }
    const resource = req.body?.resource
    if (!resource) return res.status(400).json({ code: 'FAIL', message: '缺少 resource' })
    const data = decryptNotifyResource(resource)
    // data 含 out_trade_no / transaction_id / trade_state / amount 等
    if (data.trade_state === 'SUCCESS') {
      await Order.updateOne(
        { orderNo: data.out_trade_no },
        { payStatus: 'paid', status: 'paid', paidAt: new Date() },
      )
    }
    res.json({ code: 'SUCCESS', message: '成功' })
  } catch (e) {
    console.error('[wxpay notify] error:', e)
    res.status(500).json({ code: 'FAIL', message: '处理失败' })
  }
})

// POST /api/orders/:id/ship —— 商家/管理员发货
router.post('/:id/ship', auth, requireRole('merchant', 'admin'), async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
    if (!order) return res.status(404).json({ message: '订单不存在' })
    if (order.payStatus !== 'paid') return res.status(400).json({ message: '订单未支付' })

    // 商家只能给自己的订单发货
    if (req.user!.role === 'merchant') {
      const mid = req.user!.merchantId
      if (!mid || !(order.merchantIds || []).map(String).includes(mid)) {
        return res.status(403).json({ message: '无权操作该订单' })
      }
    }

    order.trackingNo = req.body.trackingNo
    order.trackingCompany = req.body.trackingCompany || '顺丰'
    order.status = 'shipped'
    order.shippedAt = new Date()
    await order.save()

    const buyer = await User.findById(order.userId)
    sendSubscribeMessage({
      openid: buyer?.openid || '',
      templateId: config.wxsubscribe.shipTplId,
      page: `pages/order-detail/index?id=${order._id}`,
      data: {
        thing1: { value: order.items?.[0]?.name || '商品' },
        character_string2: { value: order.trackingNo || '' },
        thing3: { value: order.trackingCompany || '顺丰' },
      },
    })
    res.json(order)
  } catch (e) {
    next(e)
  }
})

// POST /api/orders/:id/refund —— 用户申请退款
router.post('/:id/refund', auth, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
    if (!order || String(order.userId) !== req.user!.id) {
      return res.status(404).json({ message: '订单不存在' })
    }
    if (order.payStatus !== 'paid') {
      return res.status(400).json({ message: '订单未支付,无法申请售后' })
    }
    if (order.refundStatus && order.refundStatus !== 'none') {
      return res.status(400).json({ message: '该订单已申请过售后' })
    }
    order.refundStatus = 'applied'
    order.refundReason = req.body.reason || ''
    order.refundAppliedAt = new Date()
    await order.save()
    res.json(order)
  } catch (e) {
    next(e)
  }
})

// POST /api/orders/:id/refund/handle —— 商家/管理员处理退款
router.post('/:id/refund/handle', auth, requireRole('merchant', 'admin'), async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
    if (!order) return res.status(404).json({ message: '订单不存在' })
    if (req.user!.role === 'merchant') {
      const mid = req.user!.merchantId
      if (!mid || !(order.merchantIds || []).map(String).includes(mid)) {
        return res.status(403).json({ message: '无权操作该订单' })
      }
    }
    if (order.refundStatus !== 'applied') {
      return res.status(400).json({ message: '该订单没有待处理的售后申请' })
    }
    const approve = req.body.approve
    order.refundNote = req.body.note || ''
    order.refundHandledAt = new Date()
    if (approve) {
      order.refundStatus = 'refunded'
      order.status = 'cancelled'
      // 回补库存
      for (const it of order.items) {
        await Product.updateOne(
          { _id: it.productId },
          { $inc: { stock: it.qty!, sales: -it.qty! } },
        )
      }
    } else {
      order.refundStatus = 'rejected'
    }
    await order.save()
    res.json(order)
  } catch (e) {
    next(e)
  }
})

// POST /api/orders/:id/confirm —— 用户确认收货
router.post('/:id/confirm', auth, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
    if (!order || String(order.userId) !== req.user!.id) {
      return res.status(404).json({ message: '订单不存在' })
    }
    order.status = 'completed'
    order.completedAt = new Date()
    await order.save()
    res.json(order)
  } catch (e) {
    next(e)
  }
})

// POST /api/orders/:id/cancel —— 取消订单(未发货可取消,回补库存)
router.post('/:id/cancel', auth, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
    if (!order || String(order.userId) !== req.user!.id) {
      return res.status(404).json({ message: '订单不存在' })
    }
    if (order.status === 'shipped' || order.status === 'completed') {
      return res.status(400).json({ message: '已发货订单无法取消' })
    }
    order.status = 'cancelled'
    await order.save()
    // 回补库存
    for (const it of order.items) {
      await Product.updateOne({ _id: it.productId }, { $inc: { stock: it.qty!, sales: -it.qty! } })
    }
    res.json(order)
  } catch (e) {
    next(e)
  }
})

export default router
