import { app } from './app.js'
import { env } from './config/env.js'

const port = process.env.PORT ? Number(process.env.PORT) : env.API_PORT

app.listen(port, () => {
  console.info(JSON.stringify({ level: 'info', message: 'WindLab API started', port, environment: env.NODE_ENV }))
})
