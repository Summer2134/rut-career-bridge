import {
  sqliteTable,
  integer,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
export const users = sqliteTable("users", {
  id: integer().primaryKey({ autoIncrement: true }),
  identity: text().notNull().unique(),
  role: text().notNull(),
  name: text().notNull(),
  info: text().notNull(),
  status: text().notNull(),
  file: integer().default(0),
});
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
