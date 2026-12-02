/**
 * Collection Schemas
 *
 * All collections with columns and RBAC permissions.
 * Single source of truth — imported by both worker and frontend.
 *
 * Add schemas by creating a file in src/schemas/ and importing it here.
 */

import type { CollectionSchema } from 'deepspace/schema'
import { usersSchema } from './schemas/users-schema'
import { settingsSchema } from './schemas/admin-schema'

import { messagingSchemas } from './schemas/messaging-schema'

import { aiChatSchemas } from './schemas/ai-chat-schema'
import { studyRoomsSchema } from './schemas/study-rooms-schema'
import { profilesSchema } from './schemas/profiles-schema'
import { progressSchema } from './schemas/progress-schema'
import { activitySchema } from './schemas/activity-schema'
import { sessionsSchema } from './schemas/sessions-schema'
import { pollsSchema, pollVotesSchema } from './schemas/polls-schema'
import { giaSchemas } from './schemas/gia-schema'
import { syllabusProgressSchema } from './schemas/syllabus-schema'
import { gamificationSchemas } from './schemas/gamification-schema'
import { safetySchemas } from './schemas/safety-schema'

export const schemas: CollectionSchema[] = [
  ...aiChatSchemas,
  ...messagingSchemas,
  studyRoomsSchema,
  profilesSchema,
  progressSchema,
  activitySchema,
  sessionsSchema,
  pollsSchema,
  pollVotesSchema,
  ...giaSchemas,
  syllabusProgressSchema,
  ...gamificationSchemas,
  ...safetySchemas,
  usersSchema,
  settingsSchema,
]
