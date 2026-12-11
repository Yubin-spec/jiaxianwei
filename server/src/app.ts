import express from 'express'
import cors from 'cors'
import path from 'path'
import { config } from './config'
import { connectDB } from './db'
import { errorHandler } from './middlewares/error'
import authRoutes from './routes/auth'
import productRoutes from './routes/products'
import merchantRoutes from './routes/merchants'
import merchantConsoleRoutes from './routes/merchant'
import orderRoutes from './routes/orders'
import adminRoutes from './routes/admin'
import uploadRoutes from './routes/upload'
import regionRoutes from './routes/regions'
import userRoutes from './routes/user'
import reviewRoutes from './routes/reviews'

const app = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')))

app.get('/api/health', (_req, res) => res.json({ ok: true }))
app.use('/api/auth', authRoutes)
app.use('/api/products', productRoutes)
app.use('/api/merchants', merchantRoutes)
app.use('/api/merchant', merchantConsoleRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/upload', uploadRoutes)
app.use('/api/regions', regionRoutes)
app.use('/api/user', userRoutes)
app.use('/api/reviews', reviewRoutes)

app.use(errorHandler)

connectDB()
  .then(() => {
    app.listen(config.port, () => {
      console.log(`🚀 Server running at http://localhost:${config.port}`)
    })
  })
  .catch((err) => {
    console.error('❌ Database connect failed:', err)
    process.exit(1)
  })
