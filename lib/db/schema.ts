import {
  pgTable,
  serial,
  varchar,
  text,
  timestamp,
  integer,
  pgEnum,
  decimal,
  boolean,
  jsonb
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: varchar('role', { length: 20 }).notNull().default('member'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  deletedAt: timestamp('deleted_at'),
});

export const teams = pgTable('teams', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  stripeCustomerId: text('stripe_customer_id').unique(),
  stripeSubscriptionId: text('stripe_subscription_id').unique(),
  stripeProductId: text('stripe_product_id'),
  planName: varchar('plan_name', { length: 50 }),
  subscriptionStatus: varchar('subscription_status', { length: 20 }),
});

export const teamMembers = pgTable('team_members', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id),
  teamId: integer('team_id')
    .notNull()
    .references(() => teams.id),
  role: varchar('role', { length: 50 }).notNull(),
  joinedAt: timestamp('joined_at').notNull().defaultNow(),
});

export const plans = pgTable('plans', {
  id: serial('id').primaryKey(),
  displayName: varchar('displayName', { length: 50 }).notNull(),
  name: varchar('name', { length: 50 }).notNull(),
  description: varchar('description', { length: 300 }).notNull(),
  monthlyPrice: integer('monthly_price').notNull(),
  annuallyPrice: integer('annuallyPrice').notNull(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  features: text('features').array().notNull().default([])
});

export const activityLogs = pgTable('activity_logs', {
  id: serial('id').primaryKey(),
  teamId: integer('team_id')
    .notNull()
    .references(() => teams.id),
  userId: integer('user_id').references(() => users.id),
  action: text('action').notNull(),
  timestamp: timestamp('timestamp').notNull().defaultNow(),
  ipAddress: varchar('ip_address', { length: 45 }),
});


// // Define the new table for transcriptions
// export const transcriptions = pgTable('transcriptions', {
//   id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
//   fileName: varchar('file_name', { length: 255 }).notNull(),
//   status: varchar('status', { length: 50 }).default('uploaded').notNull(),
//   createdAt: timestamp('created_at').defaultNow().notNull(),
//   userId: text('user_id').notNull().references(() => users.id),
//   teamId: text('team_id').notNull().references(() => teams.id),
// });

export const transcriptionStatusEnum = pgEnum(
  'transcription_status',
   ['pending', 
    'transcript processing', 
    'transcript completed', 
    'analytics processing',
    'analytics completed',
    'completed',
    'failed']);

    export const managerComments = pgTable('manager_comments', {
      id: serial('id').primaryKey(),
      content: text('content').notNull(),
      createdAt: timestamp('created_at').notNull().defaultNow(),
      
      // Foreign key linking to the specific transcription file
      transcriptionFileId: integer('transcription_file_id')
        .notNull()
        .references(() => transcriptionFiles.id, { onDelete: 'cascade' }), // If a transcript is deleted, its comments are also deleted
    
      // Foreign key linking to the user (manager) who wrote the comment
      authorId: integer('author_id')
        .notNull()
        .references(() => users.id, { onDelete: 'cascade' }), // If a user is deleted, their comments are also deleted
    });

    export const managerCommentsRelations = relations(
      managerComments,
      ({ one }) => ({
        // A comment belongs to one transcription file
        transcriptionFile: one(transcriptionFiles, {
          fields: [managerComments.transcriptionFileId],
          references: [transcriptionFiles.id],
        }),
        // A comment is written by one author (user)
        author: one(users, {
          fields: [managerComments.authorId],
          references: [users.id],
        }),
      })
    );

// New table for transcription files
export const transcriptionFiles = pgTable('transcription_files', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  url: text('url').notNull(),
  transcription: text('transcription'), 
  status: transcriptionStatusEnum('status').default('pending'), 
  userId: integer('user_id')
    .notNull()
    .references(() => users.id),
  teamId: integer('team_id')
    .notNull()
    .references(() => teams.id),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  
  // --- LLM Analysis Metrics (Nullable as they are populated later) ---

  // Ratios and Durations
  talkToListenRatio: varchar('talk_to_listen_ratio', { length: 15 }), // e.g., "40:60"
  callDuration: varchar('call_duration', { length: 15 }), // e.g., "00:15:32"
  longestRepMonologue: varchar('longest_rep_monologue', { length: 15 }), // e.g., "00:02:10"

  // Quantitative Metrics
  questionRate: decimal('question_rate', { precision: 5, scale: 2 }), // Questions per minute
  objectionCount: integer('objection_count'),
  speechRateWPM: integer('speech_rate_wpm'), // Words Per Minute

  // Scores
  objectionHandlingEffectivenessScore: decimal('objection_handling_effectiveness_score', { precision: 5, scale: 2 }),
  callPerformanceScore: decimal('call_performance_score', { precision: 5, scale: 2 }),

  // JSON / Array Metrics
  objectionTypeDistribution: jsonb('objection_type_distribution'), // e.g., { "price": 2, "timing": 1 }
  fillerWordFrequency: jsonb('filler_word_frequency'), // e.g., { "um": 10, "like": 5 }
  strengthsHighlight: text('strengths_highlight').array(), // e.g., ["Good rapport", "Clear explanation"]
  areasForImprovement: text('areas_for_improvement').array(), // e.g., ["Ask more open-ended questions"]
  
});

// Relations for the new table
export const transcriptionFilesRelations = relations(
  transcriptionFiles,
  ({ one, many }) => ({
    user: one(users, {
      fields: [transcriptionFiles.userId],
      references: [users.id]
    }),
    team: one(teams, {
      fields: [transcriptionFiles.teamId],
      references: [teams.id]
    }),
    // --- Start of The Fix ---
    // A transcription file can have many manager comments
    comments: many(managerComments),
    // --- End of The Fix --
  })
);

export const invitations = pgTable('invitations', {
  id: serial('id').primaryKey(),
  teamId: integer('team_id')
    .notNull()
    .references(() => teams.id),
  email: varchar('email', { length: 255 }).notNull(),
  role: varchar('role', { length: 50 }).notNull(),
  invitedBy: integer('invited_by')
    .notNull()
    .references(() => users.id),
  invitedAt: timestamp('invited_at').notNull().defaultNow(),
  status: varchar('status', { length: 20 }).notNull().default('pending'),
});


export const teamUsage = pgTable('team_usage', {
  id: serial('id').primaryKey(),
  teamId: integer('team_id')
    .notNull()
    .references(() => teams.id, { onDelete: 'cascade' }) // Deletes usage record if team is deleted
    .unique(), // Ensures one usage record per team

  // --- Usage Counters (for the current billing cycle) ---
  transcriptsUploaded: integer('transcripts_uploaded').notNull().default(0),
  coachingCallsUsed: integer('coaching_calls_used').notNull().default(0),
  activeMembers: integer('active_members').notNull().default(0),

  // --- Boolean Flags for Limit Status ---
  isTranscriptLimitReached: boolean('is_transcript_limit_reached').notNull().default(false),
  isMemberLimitReached: boolean('is_member_limit_reached').notNull().default(false),
  isCoachingCallLimitReached: boolean('is_coaching_call_limit_reached').notNull().default(false),
  
  // --- Timestamps for Usage Cycle Management ---
  cycleStartDate: timestamp('cycle_start_date').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});


// Relations for the new teamUsage table
export const teamUsageRelations = relations(
  teamUsage,
  ({ one }) => ({
    team: one(teams, {
      fields: [teamUsage.teamId],
      references: [teams.id]
    })
  })
);

export const teamsRelations = relations(teams, ({ many, one }) => ({
  teamMembers: many(teamMembers),
  activityLogs: many(activityLogs),
  invitations: many(invitations),
  transcriptionFiles: many(transcriptionFiles), // Add this line
  usage: one(teamUsage) // <-- Add this line for the one-to-one relationship
}));

export const usersRelations = relations(users, ({ many }) => ({
  teamMembers: many(teamMembers),
  invitationsSent: many(invitations),
  transcriptionFiles: many(transcriptionFiles),
  // --- Start of The Fix ---
  // A user can be the author of many manager comments
  comments: many(managerComments),
  // --- End of The Fix ---
}));

export const invitationsRelations = relations(invitations, ({ one }) => ({
  team: one(teams, {
    fields: [invitations.teamId],
    references: [teams.id],
  }),
  invitedBy: one(users, {
    fields: [invitations.invitedBy],
    references: [users.id],
  }),
}));

export const teamMembersRelations = relations(teamMembers, ({ one }) => ({
  user: one(users, {
    fields: [teamMembers.userId],
    references: [users.id],
  }),
  team: one(teams, {
    fields: [teamMembers.teamId],
    references: [teams.id],
  }),
}));


export const activityLogsRelations = relations(activityLogs, ({ one }) => ({
  team: one(teams, {
    fields: [activityLogs.teamId],
    references: [teams.id],
  }),
  user: one(users, {
    fields: [activityLogs.userId],
    references: [users.id],
  }),
}));

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Team = typeof teams.$inferSelect;
export type NewTeam = typeof teams.$inferInsert;
export type TeamMember = typeof teamMembers.$inferSelect;
export type NewTeamMember = typeof teamMembers.$inferInsert;
export type ActivityLog = typeof activityLogs.$inferSelect;
export type NewActivityLog = typeof activityLogs.$inferInsert;
export type Invitation = typeof invitations.$inferSelect;
export type NewInvitation = typeof invitations.$inferInsert;
export type NewManagerComment = typeof managerComments.$inferInsert;
export type NewPlan = typeof plans.$inferInsert;
export type TeamDataWithMembers = Team & {
  teamMembers: (TeamMember & {
    user: Pick<User, 'id' | 'name' | 'email'>;
  })[];
};

export enum ActivityType {
  SIGN_UP = 'SIGN_UP',
  SIGN_IN = 'SIGN_IN',
  SIGN_OUT = 'SIGN_OUT',
  UPDATE_PASSWORD = 'UPDATE_PASSWORD',
  DELETE_ACCOUNT = 'DELETE_ACCOUNT',
  UPDATE_ACCOUNT = 'UPDATE_ACCOUNT',
  CREATE_TEAM = 'CREATE_TEAM',
  REMOVE_TEAM_MEMBER = 'REMOVE_TEAM_MEMBER',
  INVITE_TEAM_MEMBER = 'INVITE_TEAM_MEMBER',
  ACCEPT_INVITATION = 'ACCEPT_INVITATION',
}
