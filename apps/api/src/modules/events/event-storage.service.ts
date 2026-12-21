import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'node:crypto'
import { env } from '../../config/env.js'
import { AppError } from '../../lib/AppError.js'

let client: ReturnType<typeof createClient> | null = null

function getClient() {
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
    throw new AppError(503, 'STORAGE_NOT_CONFIGURED', 'O armazenamento de flyers ainda não está configurado no servidor.')
  }
  client ??= createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  })
  return client
}

export async function uploadEventFlyer(adminId: string, flyerData: string) {
  const match = flyerData.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/)
  if (!match) throw new AppError(400, 'INVALID_EVENT_FLYER', 'O flyer deve ser uma imagem JPEG válida.')
  const image = Buffer.from(match[1], 'base64')
  if (!image.length || image.length > 2 * 1024 * 1024 || image[0] !== 0xff || image[1] !== 0xd8 || image[2] !== 0xff) {
    throw new AppError(400, 'INVALID_EVENT_FLYER', 'O flyer deve ter no máximo 2 MB depois de comprimido.')
  }

  let storage: ReturnType<ReturnType<typeof getClient>['storage']['from']>
  let result: Awaited<ReturnType<typeof storage.upload>>
  try {
    storage = getClient().storage.from(env.SUPABASE_STORAGE_BUCKET)
    const path = `events/${adminId}/${randomUUID()}.jpg`
    result = await storage.upload(path, image, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false })
  } catch (error) {
    if (error instanceof AppError) throw error
    console.error(JSON.stringify({ level: 'error', message: 'Event flyer storage request failed', error: error instanceof Error ? error.message : 'Storage request failed' }))
    throw new AppError(502, 'EVENT_FLYER_UPLOAD_FAILED', 'Não foi possível comunicar com o armazenamento do flyer. Tenta novamente ou publica sem imagem.')
  }
  const { data, error } = result
  if (error) {
    const missingBucket = /bucket not found|does not exist/i.test(error.message)
    throw new AppError(missingBucket ? 503 : 502, missingBucket ? 'STORAGE_BUCKET_NOT_FOUND' : 'EVENT_FLYER_UPLOAD_FAILED', missingBucket
      ? `O bucket “${env.SUPABASE_STORAGE_BUCKET}” não foi encontrado no Supabase Storage.`
      : 'Não foi possível enviar o flyer para o Supabase Storage.')
  }
  const { data: publicData } = storage.getPublicUrl(data.path)
  return publicData.publicUrl
}

export async function deleteEventFlyerIfManaged(adminId: string, flyerUrl: string | null | undefined) {
  if (!flyerUrl || !env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) return
  try {
    const prefix = `${env.SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/public/${env.SUPABASE_STORAGE_BUCKET}/`
    if (!flyerUrl.startsWith(prefix)) return
    const pathname = new URL(flyerUrl).pathname
    const path = decodeURIComponent(pathname.slice(new URL(prefix).pathname.length))
    if (!path.startsWith(`events/${adminId}/`)) return
    await getClient().storage.from(env.SUPABASE_STORAGE_BUCKET).remove([path])
  } catch {
    // An orphaned public flyer can be cleaned up later; don't mask the event error.
  }
}
