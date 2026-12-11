import mongoose from 'mongoose'

const OrderItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  name: String,
  image: String,
  price: Number, // 分
  qty: Number,
})

const AddressSchema = new mongoose.Schema(
  {
    name: String,
    phone: String,
    province: String,
    city: String,
    district: String,
    detail: String,
  },
  { _id: false },
)

const OrderSchema = new mongoose.Schema(
  {
    orderNo: { type: String, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: { type: [OrderItemSchema], default: [] },
    totalAmount: Number, // 商品总额(分)
    freight: Number, // 运费(分)
    payAmount: Number, // 实付(分)
    merchantIds: { type: [mongoose.Schema.Types.ObjectId], ref: 'Merchant', default: [] },
    payType: { type: String, enum: ['wechat', 'cod'], default: 'wechat' },
    payStatus: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid' },
    status: {
      type: String,
      enum: ['pending', 'paid', 'shipped', 'completed', 'cancelled'],
      default: 'pending',
    },
    address: { type: AddressSchema, default: {} },
    remark: String,
    trackingNo: String,
    trackingCompany: String,
    paidAt: Date,
    shippedAt: Date,
    completedAt: Date,
    // 售后/退款
    refundStatus: {
      type: String,
      enum: ['none', 'applied', 'approved', 'rejected', 'refunded'],
      default: 'none',
    },
    refundReason: String,
    refundNote: String,
    refundAppliedAt: Date,
    refundHandledAt: Date,
  },
  { timestamps: true },
)

export default mongoose.model('Order', OrderSchema)
