import * as SQLite from "expo-sqlite";

import { migration001 } from "./migrations/001_initial_schema";

const DATABASE_NAME = "commit.db";
const DATABASE_VERSION = 1;

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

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

  if (currentVersion < DATABASE_VERSION) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(migration001);
      await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION};`);
    });
  }

  return db;
}

export async function withTransaction<T>(
  work: (db: SQLite.SQLiteDatabase) => Promise<T>
): Promise<T> {
  const db = await getDatabase();
  let result: T;

  await db.withTransactionAsync(async () => {
    result = await work(db);
  });

  return result!;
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
      PRAGMA user_version = 0;
    `);
  });
  databasePromise = null;
  await getDatabase();
}
