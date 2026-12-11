import mongoose from 'mongoose'

const RegionSchema = new mongoose.Schema(
  {
    province: { type: String, required: true }, // 省
    city: { type: String, required: true }, // 市/县
    pinyin: { type: String, required: true }, // 拼音,用于排序(大写)
    letter: { type: String, required: true }, // 拼音首字母
    emoji: { type: String, default: '🍲' }, // 代表美食
  },
  { timestamps: true },
)

export default mongoose.model('Region', RegionSchema)
