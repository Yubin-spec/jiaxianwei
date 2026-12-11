import mongoose from 'mongoose'

const ReviewSchema = new mongoose.Schema(
  {
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    merchantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Merchant', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, required: true, min: 1, max: 5 }, // 1-5 星
    content: String,
    images: { type: [String], default: [] }, // 买家秀图片
    anonymous: { type: Boolean, default: false },
  },
  { timestamps: true },
)

export default mongoose.model('Review', ReviewSchema)
