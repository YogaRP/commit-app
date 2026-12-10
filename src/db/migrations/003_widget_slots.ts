export const migration003 = `
CREATE TABLE IF NOT EXISTS widget_slots (
  slot_index INTEGER PRIMARY KEY CHECK (slot_index BETWEEN 1 AND 8),
  target_type TEXT NOT NULL CHECK (target_type IN ('activity', 'group')),
  target_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(target_type, target_id)
);

CREATE INDEX IF NOT EXISTS idx_widget_slots_target
  ON widget_slots(target_type, target_id);
`;
