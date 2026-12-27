import { Router } from 'express'
import { healthRoutes } from '../modules/health/health.routes.js'
import { authRoutes } from '../modules/auth/auth.routes.js'
import { profileRoutes } from '../modules/profiles/profile.routes.js'
import { postRoutes } from '../modules/posts/post.routes.js'
import { projectRoutes } from '../modules/projects/project.routes.js'
import { eventRoutes } from '../modules/events/event.routes.js'
import { notificationRoutes } from '../modules/notifications/notification.routes.js'
import { connectionRoutes } from '../modules/connections/connection.routes.js'
import { adminRoutes } from '../modules/admin/admin.routes.js'
import { communityRoutes } from '../modules/communities/community.routes.js'
import { learningRoutes } from '../modules/learning/learning.routes.js'

export const apiRoutes = Router()
apiRoutes.use('/health', healthRoutes)
apiRoutes.use('/auth', authRoutes)
apiRoutes.use('/profiles', profileRoutes)
apiRoutes.use('/posts', postRoutes)
apiRoutes.use('/projects', projectRoutes)
apiRoutes.use('/events', eventRoutes)
apiRoutes.use('/notifications', notificationRoutes)
apiRoutes.use('/connections', connectionRoutes)
apiRoutes.use('/admin', adminRoutes)
apiRoutes.use('/communities', communityRoutes)
apiRoutes.use('/learning', learningRoutes)
