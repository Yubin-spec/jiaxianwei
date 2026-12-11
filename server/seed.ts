import mongoose from 'mongoose'
import Merchant from './src/models/Merchant'
import Product from './src/models/Product'
import Region from './src/models/Region'
import { config } from './src/config'

const REGIONS = [
  // 甘肃
  { province: '甘肃', city: '兰州', pinyin: 'LANZHOU', letter: 'L', emoji: '🍜' },
  { province: '甘肃', city: '平凉', pinyin: 'PINGLIANG', letter: 'P', emoji: '🍜' },
  { province: '甘肃', city: '天水', pinyin: 'TIANSHUI', letter: 'T', emoji: '🍜' },
  { province: '甘肃', city: '静宁', pinyin: 'JINGNING', letter: 'J', emoji: '🍗' },
  { province: '甘肃', city: '庆阳', pinyin: 'QINGYANG', letter: 'Q', emoji: '🍜' },
  // 陕西
  { province: '陕西', city: '西安', pinyin: 'XIAN', letter: 'X', emoji: '🍜' },
  { province: '陕西', city: '宝鸡', pinyin: 'BAOJI', letter: 'B', emoji: '🍜' },
  // 四川
  { province: '四川', city: '成都', pinyin: 'CHENGDU', letter: 'C', emoji: '🍲' },
  { province: '四川', city: '绵阳', pinyin: 'MIANYANG', letter: 'M', emoji: '🍜' },
  { province: '四川', city: '自贡', pinyin: 'ZIGONG', letter: 'Z', emoji: '🐰' },
  // 湖南
  { province: '湖南', city: '长沙', pinyin: 'CHANGSHA', letter: 'C', emoji: '🌶️' },
  { province: '湖南', city: '岳阳', pinyin: 'YUEYANG', letter: 'Y', emoji: '🦞' },
  // 广东
  { province: '广东', city: '广州', pinyin: 'GUANGZHOU', letter: 'G', emoji: '🍤' },
  { province: '广东', city: '潮州', pinyin: 'CHAOZHOU', letter: 'C', emoji: '🍡' },
  // 浙江
  { province: '浙江', city: '杭州', pinyin: 'HANGZHOU', letter: 'H', emoji: '🍜' },
  { province: '浙江', city: '温州', pinyin: 'WENZHOU', letter: 'W', emoji: '🍚' },
]

async function seed() {
  await mongoose.connect(config.mongoUri)
  console.log('✅ 已连接 MongoDB')

  // 清空旧数据
  await Region.deleteMany({})
  await Merchant.deleteMany({})
  await Product.deleteMany({})

  // 写入地区目录
  const regions = await Region.insertMany(REGIONS)
  const pingliang = regions.find((r) => r.province === '甘肃' && r.city === '平凉')
  console.log(`✅ 地区目录:${regions.length} 个市县`)

  // 示例商家(关联到平凉)
  const merchant = await Merchant.create({
    name: '平凉马家羊肉泡馍',
    contactName: '马师傅',
    contactPhone: '13800000000',
    region: '甘肃平凉崆峒区',
    regionId: pingliang?._id,
    category: '羊肉泡馍',
    intro: '三代传承,现熬羊汤,还原地道家乡味道',
    status: 'approved',
    reviewNote: '示例商家,已审核通过',
  })

  const products = await Product.insertMany([
    {
      merchantId: merchant._id,
      name: '正宗平凉羊肉泡馍',
      subtitle: '现熬羊汤 · 还原家乡味',
      description: '精选本地羊,现熬骨汤,配锅盔/饦饦馍。真空锁鲜,冷链直发。',
      price: 5800,
      originalPrice: 6800,
      stock: 100,
      shippingType: 'cold',
      freight: 1500,
      cookGuide: '整袋入沸水煮 5 分钟即可,肉汤馍三者汇一碗。',
      traceInfo: '产地:甘肃平凉崆峒区 · 当天现做 · 冷链发货',
      status: 'on',
    },
    {
      merchantId: merchant._id,
      name: '静宁烧鸡',
      subtitle: '卤香入骨 · 常温可寄',
      description: '平凉静宁特产,老汤卤制,肉质紧实入味。',
      price: 6800,
      originalPrice: 7800,
      stock: 200,
      shippingType: 'normal',
      freight: 800,
      cookGuide: '开袋即食,或隔水加热 3 分钟更香。',
      traceInfo: '产地:甘肃静宁 · 传统老汤卤制',
      status: 'on',
    },
    {
      merchantId: merchant._id,
      name: '平凉锅盔',
      subtitle: '外酥里软 · 干香耐存',
      description: '老面发酵,炭火烙制,是羊肉泡馍的经典搭档。',
      price: 1500,
      originalPrice: 1800,
      stock: 300,
      shippingType: 'normal',
      freight: 600,
      cookGuide: '切片配羊肉泡馍,或干吃均佳。',
      traceInfo: '产地:甘肃平凉崆峒区',
      status: 'on',
    },
  ])

  console.log('✅ 示例商家:', merchant.name)
  console.log('✅ 示例商品:', products.map((p) => p.name).join('、'))
  await mongoose.disconnect()
  console.log('✅ 种子数据写入完成')
}

seed().catch((e) => {
  console.error('❌ 种子数据失败:', e)
  process.exit(1)
})
