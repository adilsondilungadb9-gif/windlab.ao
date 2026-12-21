import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'node:crypto'
import { env } from '../../config/env.js'
import { AppError } from '../../lib/AppError.js'
import { deleteManagedStorageMedia } from '../../lib/storage-media.js'

let storageClient: ReturnType<typeof createClient> | null = null

function getStorageClient() {
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
    throw new AppError(503, 'STORAGE_NOT_CONFIGURED', 'O armazenamento de fotografias ainda não está configurado no servidor.')
  }
  storageClient ??= createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  })
  return storageClient
}

export async function uploadProfilePhoto(userId: string, photoData: string) {
  const match = photoData.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/)
  if (!match) throw new AppError(400, 'INVALID_PROFILE_PHOTO', 'A fotografia enviada não é válida.')
  const image = Buffer.from(match[1], 'base64')
  if (!image.length || image.length > 350 * 1024) {
    throw new AppError(400, 'PROFILE_PHOTO_TOO_LARGE', 'A fotografia deve ter menos de 350 KB depois de comprimida.')
  }
  if (image[0] !== 0xff || image[1] !== 0xd8 || image[2] !== 0xff) {
    throw new AppError(400, 'INVALID_PROFILE_PHOTO', 'O ficheiro enviado não é uma fotografia JPEG válida.')
  }

  const path = `${userId}/${randomUUID()}.jpg`
  const { data, error } = await getStorageClient().storage
    .from(env.SUPABASE_STORAGE_BUCKET)
    .upload(path, image, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false })

  if (error) {
    const bucketMissing = error.message.toLowerCase().includes('bucket not found')
      || error.message.toLowerCase().includes('does not exist')
    throw new AppError(
      bucketMissing ? 503 : 502,
      bucketMissing ? 'STORAGE_BUCKET_NOT_FOUND' : 'STORAGE_UPLOAD_FAILED',
      bucketMissing
        ? `Cria o bucket público “${env.SUPABASE_STORAGE_BUCKET}” no Supabase Storage e tenta novamente.`
        : 'O Supabase não conseguiu guardar a fotografia. Confirma a ligação e as permissões do Storage.',
    )
  }

  const { data: publicData } = getStorageClient().storage.from(env.SUPABASE_STORAGE_BUCKET).getPublicUrl(data.path)
  return { photoUrl: publicData.publicUrl }
}

export async function deleteProfilePhotoIfManaged(userId: string, photoUrl: string | null | undefined) {
  return deleteManagedStorageMedia(photoUrl, `${userId}/`)
}