import mongoose from 'mongoose'

const MerchantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    contactName: String,
    contactPhone: String,
    region: String, // 例如:甘肃平凉崆峒区
    regionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Region' }, // 关联到地区目录
    category: String, // 品类:羊肉泡馍 / 烧鸡 / ...
    intro: String, // 商家/作坊介绍、品牌故事
    rating: { type: Number, default: 0 }, // 平均评分
    ratingCount: { type: Number, default: 0 }, // 评价数
    licenseUrl: String, // 营业执照
    foodLicenseUrl: String, // 食品经营/生产许可证
    photos: { type: [String], default: [] }, // 门头/生产环境照片
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    reviewNote: String, // 审核备注
    reviewedAt: Date,
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
)

export default mongoose.model('Merchant', MerchantSchema)
