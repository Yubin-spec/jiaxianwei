import { Router } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { nanoid } from 'nanoid'
import { auth } from '../middlewares/auth'
import { uploadToCos } from '../services/cos'

const uploadDir = path.join(process.cwd(), 'uploads')
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true })
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg'
    cb(null, nanoid(12) + ext)
  },
})

const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } })

const router = Router()

// POST /api/upload —— 上传图片,返回完整 URL(启用 COS 则返回云端链接)
router.post('/', auth, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: '未收到文件' })
    const localUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`
    const cosUrl = await uploadToCos(req.file.path, req.file.filename)
    res.json({ url: cosUrl || localUrl })
  } catch (e) {
    next(e)
  }
})

export default router
