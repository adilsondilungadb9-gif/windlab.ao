import { app } from './app.js'
import { env } from './config/env.js'

app.listen(env.API_PORT, () => {
  console.info(JSON.stringify({ level: 'info', message: 'WindLab API started', port: env.API_PORT, environment: env.NODE_ENV }))
})
