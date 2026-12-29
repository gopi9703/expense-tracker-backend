import {pgTable, varchar, uuid, text, boolean, timestamp, uniqueIndex, numeric, pgEnum, index, integer} from 'drizzle-orm/pg-core';
import { validTransactionMethods } from '../../Util/index.js';

export const userTable = pgTable('user', {
  id: uuid().primaryKey().notNull().defaultRandom(),
  firstName: varchar('firstName', { length: 255 }).notNull(),
  lastName: varchar('lastName', { length: 255 }),
  email: varchar('email', { length: 255 }).notNull(),
  age: integer("age").notNull(),
  password: varchar('password', { length: 255 }).notNull(),
  salt: text('salt').notNull(),
  isActive: boolean('isActive').notNull().default(true),
  createdAt: timestamp('createdAt', {withTimezone: true}).defaultNow().notNull(),
  updatedAt: timestamp('updatedAt', {withTimezone: true}).defaultNow().notNull()
    }, (table) => [
        uniqueIndex('user_email_unique').on(table.email)
    ]);


export const transactionTypeEnum = pgEnum('transactionType', ['INCOME', 'EXPENSE']);

export const transactionMethod = pgEnum('transactionMethod', validTransactionMethods);

 export const expenseTable = pgTable("expenses", {  
  id: uuid().primaryKey().notNull().defaultRandom(),
  userId: uuid().notNull().references(() => userTable.id),
  amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
  description: text('description'),
  createdAt: timestamp('createdAt', {withTimezone: true}).defaultNow().notNull(),
  updatedAt: timestamp('updatedAt', {withTimezone: true}).defaultNow().notNull(),
  category: varchar('category', { length: 255 }).notNull(),
  transactionDate: timestamp('transactionDate', {withTimezone: true}).defaultNow().notNull(),
  transactionType: transactionTypeEnum('transactionType').notNull(),
  transactionMethod: transactionMethod('transactionMethod').notNull().default('OTHERS')
 }, (table) => [
      index("expenses_user_id_idx").on(table.userId),
      index("expenses_user_date_idx").on(
      table.userId,
      table.transactionDate
    ),
 ]);