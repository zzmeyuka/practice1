import 'dotenv/config'
import { createApp, announceRoutes } from './app.js'

const port = Number(process.env.SERVER_PORT || 5000)
const app = createApp()

app.listen(port, () => announceRoutes(port))
