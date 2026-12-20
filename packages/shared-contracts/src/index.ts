import { z } from 'zod';

export const ToneIdSchema = z.enum(['ngang', 'huyen', 'sac', 'hoi', 'nga', 'nang']);

export const AvatarIdSchema = z.enum(['ga-nang', 'tho-bong', 'meo-muop', 'cun-con', 'cao-nho', 'gau-truc']);

export const ParentRoleSchema = z.enum(['parent', 'teacher']);

export const VoiceRegionSchema = z.enum(['north', 'south']);
export type VoiceRegion = z.infer<typeof VoiceRegionSchema>;

export const MasteryItemTypeSchema = z.enum(['letter', 'digraph', 'tone', 'rime', 'word']);

export const CreateHouseholdRequestSchema = z.object({
  role: ParentRoleSchema.default('parent'),
  displayName: z.string().trim().min(1, 'Bé tên là gì nhỉ?').max(32),
  ageYears: z.number().int().min(3).max(6),
  avatarId: AvatarIdSchema.default('ga-nang'),
});

export const CreateProfileRequestSchema = z.object({
  displayName: z.string().trim().min(1).max(32),
  ageYears: z.number().int().min(3).max(6),
  avatarId: AvatarIdSchema.default('ga-nang'),
});

export const UpdateProfileRequestSchema = z.object({
  displayName: z.string().trim().min(1).max(32).optional(),
  ageYears: z.number().int().min(3).max(6).optional(),
  avatarId: AvatarIdSchema.optional(),
  voiceRate: z.number().min(0.65).max(1.15).optional(),
});

export const ChildProfileSchema = z.object({
  id: z.string(),
  householdId: z.string(),
  displayName: z.string(),
  ageYears: z.number().int().min(3).max(6),
  avatarId: AvatarIdSchema,
  voiceRate: z.number(),
  streakDays: z.number().int().min(0),
  totalStars: z.number().int().min(0),
  lastActiveDate: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const MasteryRecordSchema = z.object({
  itemKey: z.string().min(1).max(32),
  itemType: MasteryItemTypeSchema,
  box: z.number().int().min(1).max(5),
  correctCount: z.number().int().min(0),
  attemptCount: z.number().int().min(0),
  nextReviewAt: z.string(),
  updatedAt: z.string(),
});

export const CompletedSessionEventSchema = z.object({
  id: z.string().min(4).max(64),
  lessonId: z.string().min(1).max(64),
  starsEarned: z.number().int().min(0).max(5),
  accuracyPct: z.number().int().min(0).max(100),
  durationSec: z.number().int().min(1).max(3600),
  wordsPracticed: z.array(z.string().min(1).max(32)).max(30),
  completedAt: z.string(),
});

export const SyncBatchRequestSchema = z.object({
  sessions: z.array(CompletedSessionEventSchema).max(50).default([]),
  masteryUpdates: z.array(MasteryRecordSchema).max(200).default([]),
  activeDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const CustomWordInputSchema = z.object({
  word: z.string().trim().min(1, 'Vui lòng nhập từ Tiếng Việt').max(24),
  hintSentence: z.string().trim().max(140).optional().default(''),
  category: z.string().trim().min(1).max(32).default('Gia đình'),
});

export const CustomWordSchema = z.object({
  id: z.string(),
  householdId: z.string(),
  word: z.string(),
  hintSentence: z.string(),
  category: z.string(),
  displaySpelling: z.string(),
  ttsSpelling: z.string(),
  createdAt: z.string(),
});

export const ParentSettingsSchema = z.object({
  householdId: z.string(),
  dailyLimitMinutes: z.number().int().min(5).max(60),
  audioSpeed: z.number().min(0.65).max(1.15),
  teacherRegion: VoiceRegionSchema.default('north'),
  praiseRegion: VoiceRegionSchema.default('south'),
  teacherVolume: z.number().min(0.2).max(1.5).default(1.0),
  praiseVolume: z.number().min(0.2).max(1.5).default(1.0),
  showPhoneticHints: z.boolean(),
  reducedMotion: z.boolean(),
  updatedAt: z.string(),
});

export const UpdateParentSettingsRequestSchema = z.object({
  dailyLimitMinutes: z.number().int().min(5).max(60).optional(),
  audioSpeed: z.number().min(0.65).max(1.15).optional(),
  teacherRegion: VoiceRegionSchema.optional(),
  praiseRegion: VoiceRegionSchema.optional(),
  teacherVolume: z.number().min(0.2).max(1.5).optional(),
  praiseVolume: z.number().min(0.2).max(1.5).optional(),
  showPhoneticHints: z.boolean().optional(),
  reducedMotion: z.boolean().optional(),
});

export const BlendRequestSchema = z.object({
  onset: z.string().max(4).nullable().default(null),
  rime: z.string().min(1).max(8),
  tone: ToneIdSchema.default('ngang'),
});

export const DashboardResponseSchema = z.object({
  profile: ChildProfileSchema,
  kpis: z.object({
    totalStars: z.number().int(),
    totalSessions: z.number().int(),
    wordsPracticedCount: z.number().int(),
    masteredPhonemesCount: z.number().int(),
    streakDays: z.number().int(),
    minutesToday: z.number().int(),
  }),
  weekActivity: z.array(
    z.object({
      date: z.string(),
      dayLabel: z.string(),
      sessions: z.number().int(),
      stars: z.number().int(),
    })
  ),
  mastery: z.array(MasteryRecordSchema),
  recentSessions: z.array(CompletedSessionEventSchema),
});

export type CreateHouseholdRequest = z.infer<typeof CreateHouseholdRequestSchema>;
export type CreateProfileRequest = z.infer<typeof CreateProfileRequestSchema>;
export type UpdateProfileRequest = z.infer<typeof UpdateProfileRequestSchema>;
export type ChildProfile = z.infer<typeof ChildProfileSchema>;
export type MasteryRecord = z.infer<typeof MasteryRecordSchema>;
export type CompletedSessionEvent = z.infer<typeof CompletedSessionEventSchema>;
export type SyncBatchRequest = z.infer<typeof SyncBatchRequestSchema>;
export type CustomWordInput = z.infer<typeof CustomWordInputSchema>;
export type CustomWord = z.infer<typeof CustomWordSchema>;
export type ParentSettings = z.infer<typeof ParentSettingsSchema>;
export type UpdateParentSettingsRequest = z.infer<typeof UpdateParentSettingsRequestSchema>;
export type DashboardResponse = z.infer<typeof DashboardResponseSchema>;
export type AvatarId = z.infer<typeof AvatarIdSchema>;
