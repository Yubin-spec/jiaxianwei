import mongoose from 'mongoose'

const AddressSchema = new mongoose.Schema(
  {
    name: String,
    phone: String,
    province: String,
    city: String,
    district: String,
    detail: String,
    isDefault: { type: Boolean, default: false },
  },
  { _id: true },
)

const UserSchema = new mongoose.Schema(
  {
    openid: { type: String, required: true, unique: true },
    nickname: String,
    avatar: String,
    phone: String,
    role: { type: String, enum: ['user', 'merchant', 'admin'], default: 'user' },
    merchantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Merchant' },
    addresses: { type: [AddressSchema], default: [] },
  },
  { timestamps: true },
)

export default mongoose.model('User', UserSchema)
