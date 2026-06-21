import express, {
  type Request,
  type Response,
} from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import userRoutes from './routes/users.js'
import floorRoutes from './routes/floors.js'
import seatRoutes from './routes/seats.js'
import timeslotRoutes from './routes/timeslots.js'
import reservationRoutes from './routes/reservations.js'
import adminRoutes from './routes/admin.js'

dotenv.config()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

app.use('/api/users', userRoutes)
app.use('/api/floors', floorRoutes)
app.use('/api/seats', seatRoutes)
app.use('/api/time-slots', timeslotRoutes)
app.use('/api/reservations', reservationRoutes)
app.use('/api/admin', adminRoutes)

app.use(
  '/api/health',
  (req: Request, res: Response): void => {
    res.status(200).json({
      success: true,
      message: 'ok',
    })
  },
)

app.use((error: Error, req: Request, res: Response): void => {
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  })
})

app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

export default app
