import { Router } from 'express'
import { asyncHandler } from '../../middleware/asyncHandler.js'
import { originGuard } from '../../middleware/originGuard.js'
import { requireAuth } from '../auth/auth.middleware.js'
import { createCommentController, createPostController, listCommentsController, listPostsController, setPostReactionController } from './post.controller.js'

export const postRoutes = Router()

postRoutes.use(requireAuth)
postRoutes.get('/', asyncHandler(listPostsController))
postRoutes.post('/', originGuard, asyncHandler(createPostController))
postRoutes.put('/:postId/reaction', originGuard, asyncHandler(setPostReactionController))
postRoutes.get('/:postId/comments', asyncHandler(listCommentsController))
postRoutes.post('/:postId/comments', originGuard, asyncHandler(createCommentController))
