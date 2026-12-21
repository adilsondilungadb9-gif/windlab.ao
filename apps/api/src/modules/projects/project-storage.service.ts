import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { env } from '../../config/env.js'
import { AppError } from '../../lib/AppError.js'

function storage() {
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
    throw new AppError(503, 'STORAGE_NOT_CONFIGURED', 'O armazenamento de capas ainda não está configurado.')
  }
  return createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  }).storage.from(env.SUPABASE_STORAGE_BUCKET)
}

export async function uploadProjectCover(userId: string, data: string) {
  const match = data.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/)
  if (!match) throw new AppError(400, 'INVALID_PROJECT_COVER', 'A capa deve ser uma imagem JPEG válida.')
  const image = Buffer.from(match[1], 'base64')
  if (image.length > 2 * 1024 * 1024 || image[0] !== 0xff || image[1] !== 0xd8 || image[2] !== 0xff) {
    throw new AppError(400, 'INVALID_PROJECT_COVER', 'A capa deve ter até 2 MB após compressão.')
  }
  const bucket = storage()
  const path = `projects/${userId}/${randomUUID()}.jpg`
  const { error } = await bucket.upload(path, image, { contentType: 'image/jpeg', cacheControl: '31536000' })
  if (error) throw new AppError(502, 'PROJECT_COVER_UPLOAD_FAILED', 'Não foi possível guardar a capa no Supabase Storage.')
  return { url: bucket.getPublicUrl(path).data.publicUrl, path }
}

export async function removeProjectCover(path: string) {
  try { await storage().remove([path]) } catch { /* Preserve the original error. */ }
}
