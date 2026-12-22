import { relations } from 'drizzle-orm';
import { integer, pgTable, serial, text, timestamp, boolean } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  displayName: text('display_name'),
  academicYear: text('academic_year').default('3as_bac'),
  stream: text('stream').default('tech_math'),
  techBranch: text('tech_branch').default('civil'),
  wilaya: text('wilaya').default('16 - الجزائر العاصمة'),
  targetGrade: text('target_grade').default('18.00'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const studentNotes = pgTable('student_notes', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  subject: text('subject').notNull(),
  academicYear: text('academic_year').notNull(),
  tags: text('tags'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const studyTasks = pgTable('study_tasks', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  title: text('title').notNull(),
  subject: text('subject').notNull(),
  academicYear: text('academic_year').notNull(),
  isCompleted: boolean('is_completed').default(false),
  googleTaskId: text('google_task_id'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const usersRelations = relations(users, ({ many }) => ({
  notes: many(studentNotes),
  tasks: many(studyTasks),
}));

export const notesRelations = relations(studentNotes, ({ one }) => ({
  user: one(users, {
    fields: [studentNotes.userId],
    references: [users.id],
  }),
}));

export const tasksRelations = relations(studyTasks, ({ one }) => ({
  user: one(users, {
    fields: [studyTasks.userId],
    references: [users.id],
  }),
}));
