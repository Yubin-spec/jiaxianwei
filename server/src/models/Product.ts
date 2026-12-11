import mongoose from 'mongoose'

const ProductSchema = new mongoose.Schema(
  {
    merchantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Merchant', required: true },
    name: { type: String, required: true },
    subtitle: String,
    description: String, // 图文介绍
    images: { type: [String], default: [] },
    price: { type: Number, required: true }, // 单价(分)
    originalPrice: Number, // 划线价(分)
    stock: { type: Number, default: 0 },
    shippingType: { type: String, enum: ['cold', 'normal'], default: 'normal' }, // 冷链 / 常温
    freight: { type: Number, default: 0 }, // 运费(分)
    cookGuide: String, // 还原说明(怎么做)
    qcReportUrl: String, // 质检报告
    traceInfo: String, // 溯源信息(产地/作坊/生产日期)
    status: { type: String, enum: ['draft', 'on', 'off'], default: 'draft' }, // 上架状态
    sales: { type: Number, default: 0 },
  },
  { timestamps: true },
)

export default mongoose.model('Product', ProductSchema)
