export const migration004 = `
CREATE TABLE widget_slots_v4 (
  slot_index INTEGER PRIMARY KEY CHECK (slot_index BETWEEN 1 AND 8),
  target_type TEXT NOT NULL CHECK (target_type IN ('activity', 'group')),
  target_id TEXT NOT NULL,
  assigned_at TEXT NOT NULL,
  UNIQUE(target_type, target_id)
);

INSERT INTO widget_slots_v4 (slot_index, target_type, target_id, assigned_at)
SELECT slot_index, target_type, target_id, created_at FROM widget_slots;

DROP TABLE widget_slots;
ALTER TABLE widget_slots_v4 RENAME TO widget_slots;

CREATE INDEX idx_widget_slots_target
  ON widget_slots(target_type, target_id);
`;
