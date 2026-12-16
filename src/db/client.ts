import * as SQLite from "expo-sqlite";

import { migration001 } from "./migrations/001_initial_schema";
import { migration002 } from "./migrations/002_notification_messages";
import { migration003 } from "./migrations/003_widget_slots";
import { migration004 } from "./migrations/004_widget_slot_assigned_at";
import { migration005 } from "./migrations/005_widget_slot_placement";
import { migration006 } from "./migrations/006_reminder_message_order";

const DATABASE_NAME = "commit.db";
const DATABASE_VERSION = 6;

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;
// Expo's non-exclusive transactions share a connection, so serialize callers.
let transactionQueue: Promise<void> = Promise.resolve();

export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = openDatabase();
  }
  return databasePromise;
}

async function openDatabase(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  await db.execAsync("PRAGMA foreign_keys = ON;");

  const row = await db.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version;"
  );
  const currentVersion = row?.user_version ?? 0;

  if (currentVersion < 1) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(migration001);
      await db.execAsync("PRAGMA user_version = 1;");
    });
  }

  if (currentVersion < 2) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(migration002);
      await db.execAsync("PRAGMA user_version = 2;");
    });
  }

  if (currentVersion < 3) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(migration003);
      await db.execAsync("PRAGMA user_version = 3;");
    });
  }

  if (currentVersion < 4) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(migration004);
      await db.execAsync("PRAGMA user_version = 4;");
    });
  }

  if (currentVersion < DATABASE_VERSION) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(migration005);
      await db.execAsync("PRAGMA user_version = 5;");
    });
  }

  if (currentVersion < DATABASE_VERSION) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(migration006);
      await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION};`);
    });
  }

  return db;
}

export async function withTransaction<T>(
  work: (db: SQLite.SQLiteDatabase) => Promise<T>
): Promise<T> {
  const db = await getDatabase();
  let release!: () => void;
  const previousTransaction = transactionQueue;
  transactionQueue = new Promise<void>((resolve) => {
    release = resolve;
  });
  await previousTransaction;

  try {
    let result!: T;
    await db.withTransactionAsync(async () => {
      result = await work(db);
    });

    return result;
  } finally {
    release();
  }
}

export async function resetDatabase(): Promise<void> {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  await db.execAsync("PRAGMA foreign_keys = OFF;");
  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      DROP TABLE IF EXISTS daily_group_record_items;
      DROP TABLE IF EXISTS daily_group_records;
      DROP TABLE IF EXISTS daily_activity_records;
      DROP TABLE IF EXISTS group_config_days;
      DROP TABLE IF EXISTS group_config_members;
      DROP TABLE IF EXISTS group_config_versions;
      DROP TABLE IF EXISTS together_groups;
      DROP TABLE IF EXISTS activity_config_days;
      DROP TABLE IF EXISTS activity_config_versions;
      DROP TABLE IF EXISTS activities;
      DROP TABLE IF EXISTS app_settings;
      DROP TABLE IF EXISTS notification_messages;
      DROP TABLE IF EXISTS widget_slots;
      PRAGMA user_version = 0;
    `);
  });
  databasePromise = null;
  await getDatabase();
}
