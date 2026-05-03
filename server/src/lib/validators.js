import { z } from 'zod'

export function extractBearer(authHeader) {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { ok: false, error: 'Missing or malformed Authorization header' }
  }
  const token = authHeader.slice('Bearer '.length).trim()
  if (!token) return { ok: false, error: 'Empty token' }
  return { ok: true, token }
}

export const registerSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  department: z.string().min(2, 'Department is required'),
})

export const loginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
})

const taskStatus = z.enum(['todo', 'in_progress', 'done'])
const taskPriority = z.enum(['low', 'medium', 'high'])

export const createTaskSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional().default(''),
  status: taskStatus.optional(),
  priority: taskPriority.optional(),
  deadline: z
    .preprocess((v) => (v === '' ? null : v), z.union([z.string(), z.null()]).optional())
    .refine((v) => v == null || !Number.isNaN(Date.parse(v)), 'Deadline must be a valid ISO date string'),
  assignedToId: z.string().cuid().optional().nullable(),
})

export const updateTaskSchema = createTaskSchema.partial()

export function parseBody(schema, body) {
  return schema.safeParse(body)
}
