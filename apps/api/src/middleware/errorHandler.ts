import type { ErrorRequestHandler } from 'express'
import { AppError } from '../lib/AppError.js'

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    res.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
      },
    })
    return
  }

  const message = error instanceof Error ? error.message : String(error)
  if (/P1001|ECONNREFUSED|can't reach database server/i.test(message)) {
    console.error(JSON.stringify({ level: 'error', message: 'PostgreSQL is unavailable', error: message }))
    res.status(503).json({
      error: {
        code: 'DATABASE_UNAVAILABLE',
        message: 'A base de dados PostgreSQL não está disponível. Inicia o serviço PostgreSQL e tenta novamente.',
      },
    })
    return
  }

  const status = typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number'
    ? error.status
    : 500
  console.error(JSON.stringify({ level: 'error', message: 'Request failed', error: message }))
  res.status(status).json({
    error: {
      code: status === 400 ? 'BAD_REQUEST' : 'INTERNAL_SERVER_ERROR',
      message: status === 400 ? 'O pedido enviado é inválido.' : 'Ocorreu um erro inesperado.',
    },
  })
}
