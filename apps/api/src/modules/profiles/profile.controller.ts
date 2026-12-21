import type { Request, Response } from 'express'
import { AppError } from '../../lib/AppError.js'
import { getMyProfile, getPublicProfile, listPublicProfiles, listRecentMemberAvatars, updateMyProfile } from './profile.service.js'
import { updateProfileSchema } from './profile.schemas.js'
import { profilePhotoUploadSchema } from './profile.schemas.js'
import { deleteProfilePhotoIfManaged, uploadProfilePhoto } from './profile-storage.service.js'

export async function myProfileController(req: Request, res: Response) {
  if (!req.auth) throw new AppError(401, 'AUTHENTICATION_REQUIRED', 'Inicia sessão para continuar.')
  res.status(200).json({ data: { profile: await getMyProfile(req.auth.user.id) } })
}

export async function listPublicProfilesController(req: Request, res: Response) {
  const rawSearch = req.query.search
  if (rawSearch !== undefined && typeof rawSearch !== 'string') {
    throw new AppError(400, 'INVALID_SEARCH', 'O termo de pesquisa não é válido.')
  }
  const search = (rawSearch ?? '').trim()
  if (search.length > 80) throw new AppError(400, 'INVALID_SEARCH', 'A pesquisa deve ter no máximo 80 caracteres.')
  const category = req.query.category
  if (category !== undefined && category !== 'development' && category !== 'design' && category !== 'data') {
    throw new AppError(400, 'INVALID_SEARCH', 'A categoria de pesquisa não é válida.')
  }
  res.status(200).json({ data: { members: await listPublicProfiles(search, category) } })
}

export async function recentMemberAvatarsController(_req: Request, res: Response) {
  res.status(200).json({ data: { members: await listRecentMemberAvatars() } })
}

export async function updateMyProfileController(req: Request, res: Response) {
  if (!req.auth) throw new AppError(401, 'AUTHENTICATION_REQUIRED', 'Inicia sessão para continuar.')
  const parsed = updateProfileSchema.safeParse(req.body)
  if (!parsed.success) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Verifica os dados do perfil.', parsed.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    })))
  }
  res.status(200).json({ data: { profile: await updateMyProfile(req.auth.user.id, parsed.data) } })
}

export async function uploadMyProfilePhotoController(req: Request, res: Response) {
  if (!req.auth) throw new AppError(401, 'AUTHENTICATION_REQUIRED', 'Inicia sessão para continuar.')
  const parsed = profilePhotoUploadSchema.safeParse(req.body)
  if (!parsed.success) {
    throw new AppError(400, 'INVALID_PROFILE_PHOTO', 'A fotografia não é válida ou excede o limite permitido.')
  }
  const photo = await uploadProfilePhoto(req.auth.user.id, parsed.data.photoData)
  try {
    await updateMyProfile(req.auth.user.id, { photoUrl: photo.photoUrl })
  } catch (error) {
    await deleteProfilePhotoIfManaged(req.auth.user.id, photo.photoUrl)
    throw error
  }
  res.status(201).json({ data: photo })
}

export async function publicProfileController(req: Request, res: Response) {
  const username = zUsername(req.params.username)
  res.status(200).json({ data: { profile: await getPublicProfile(username) } })
}

function zUsername(value: string | string[] | undefined) {
  const username = Array.isArray(value) ? value[0] : value
  if (!username || !/^[a-z0-9._]{3,24}$/i.test(username)) {
    throw new AppError(400, 'INVALID_USERNAME', 'O nome de utilizador não é válido.')
  }
  return username
}
