export const migration006 = `
ALTER TABLE app_settings
ADD COLUMN reminder_message_index INTEGER NOT NULL DEFAULT 0
CHECK (reminder_message_index >= 0);

ALTER TABLE notification_messages
ADD COLUMN position INTEGER NOT NULL DEFAULT 0
CHECK (position >= 0);
`;
