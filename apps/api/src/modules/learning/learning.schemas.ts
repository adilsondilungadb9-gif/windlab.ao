import { z } from 'zod'

const stepInput = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(3000),
  outcome: z.string().trim().min(3).max(500),
  resourceUrl: z.string().url().max(2048).optional().or(z.literal('')),
  estimatedMinutes: z.number().int().min(5).max(1440),
  projectRequired: z.boolean().default(false),
})

export const createTrackSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(20).max(2000),
  category: z.string().trim().min(2).max(80),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']),
  durationWeeks: z.number().int().min(1).max(52),
  steps: z.array(stepInput).min(2).max(30),
})

export const updateTrackSchema = z.object({ isPublished: z.boolean() }).strict()

export const createLearningResourceSchema = z.object({
  title: z.string().trim().min(3).max(160),
  author: z.string().trim().max(160).optional().or(z.literal('')),
  description: z.string().trim().min(10).max(1000),
  category: z.string().trim().min(2).max(80),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
  url: z.string().url().max(2048),
  coverData: z.string().max(1_500_000).optional(),
})

export const updateLearningResourceSchema = z.object({ isPublished: z.boolean() }).strict()

export const enrollTrackSchema = z.object({
  currentLevel: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']),
  weeklyHours: z.number().int().min(1).max(40),
  goal: z.string().trim().max(500).optional().or(z.literal('')),
})

export const markLearningStepStudiedSchema = z.object({ studied: z.boolean() }).strict()

export const submitLearningProjectSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(2000),
  projectUrl: z.string().url().max(2048).optional().or(z.literal('')),
  publishToFeed: z.boolean().default(false),
})
