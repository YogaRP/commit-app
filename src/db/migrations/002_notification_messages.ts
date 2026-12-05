export const migration002 = `
CREATE TABLE IF NOT EXISTS notification_messages (
  id TEXT PRIMARY KEY,
  message TEXT NOT NULL CHECK (length(trim(message)) > 0),
  created_at TEXT NOT NULL
);
`;
