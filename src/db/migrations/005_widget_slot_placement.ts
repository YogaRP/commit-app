export const migration005 = `
ALTER TABLE widget_slots
ADD COLUMN was_placed INTEGER NOT NULL DEFAULT 0
CHECK (was_placed IN (0, 1));
`;
