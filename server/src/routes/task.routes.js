import { Router } from 'express'
import * as tasks from '../controllers/task.controller.js'
import { requireAuth, requireRoles } from '../middleware/auth.middleware.js'

const r = Router()

r.use(requireAuth)

// All authenticated employees can manage tasks except delete — managers & admins only.
r.get('/', tasks.listTasks)
r.get('/:id', tasks.getTask)
r.get('/:id/comments', tasks.listTaskComments)
r.get('/:id/activity', tasks.listTaskActivity)
r.post('/', tasks.createTask)
r.patch('/:id', tasks.updateTask)
r.delete('/:id', requireRoles('manager', 'admin'), tasks.deleteTask)

export default r
