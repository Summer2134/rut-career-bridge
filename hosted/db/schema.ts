import {
  sqliteTable,
  integer,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
export const users = sqliteTable(
  "users",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    identity: text().notNull().unique(),
    login: text(),
    salt: text(),
    verifier: text(),
    role: text().notNull(),
    name: text().notNull(),
    info: text().notNull(),
    status: text().notNull(),
    file: integer().default(0),
  },
  (t) => [uniqueIndex("login_unique").on(t.login)],
);
export const posts = sqliteTable("posts", {
  id: integer().primaryKey({ autoIncrement: true }),
  owner: integer()
    .notNull()
    .references(() => users.id),
  student: integer().references(() => users.id),
  title: text(),
  salary: text(),
  city: text(),
  type: text(),
  format: text(),
  exp: text(),
  text: text().notNull(),
  status: text().notNull(),
});
export const applications = sqliteTable(
  "applications",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    job: integer()
      .notNull()
      .references(() => posts.id),
    student: integer()
      .notNull()
      .references(() => users.id),
    text: text().notNull(),
    email: text().notNull(),
  },
  (t) => [uniqueIndex("one_application").on(t.job, t.student)],
);
export const sessions = sqliteTable("sessions", {
  token: text().primaryKey(),
  uid: integer()
    .notNull()
    .references(() => users.id),
  expires: integer().notNull(),
});
export const throttle = sqliteTable("throttle", {
  key: text().primaryKey(),
  count: integer().notNull(),
  expires: integer().notNull(),
});
