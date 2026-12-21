import { Router } from 'express'
import { asyncHandler } from '../../middleware/asyncHandler.js'
import { originGuard } from '../../middleware/originGuard.js'
import { requireAuth } from '../auth/auth.middleware.js'
import { createCommentController, createPostController, deletePostController, getPostController, listCommentsController, listPostsController, savePostController, setPostReactionController, updatePostController } from './post.controller.js'

export const postRoutes = Router()

postRoutes.use(requireAuth)
postRoutes.get('/', asyncHandler(listPostsController))
postRoutes.post('/', originGuard, asyncHandler(createPostController))
postRoutes.get('/:postId', asyncHandler(getPostController))
postRoutes.patch('/:postId', originGuard, asyncHandler(updatePostController))
postRoutes.delete('/:postId', originGuard, asyncHandler(deletePostController))
postRoutes.put('/:postId/saved', originGuard, asyncHandler(savePostController))
postRoutes.put('/:postId/reaction', originGuard, asyncHandler(setPostReactionController))
postRoutes.get('/:postId/comments', asyncHandler(listCommentsController))
postRoutes.post('/:postId/comments', originGuard, asyncHandler(createCommentController))
