CREATE TABLE drafts (
  id uuid PRIMARY KEY,
  title text NOT NULL,
  body text NOT NULL,
  owner_id text NOT NULL DEFAULT current_setting('powerxi.membership_id',true),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE drafts ENABLE ROW LEVEL SECURITY;
CREATE POLICY drafts_personal ON drafts USING (owner_id=current_setting('powerxi.membership_id',true)) WITH CHECK (owner_id=current_setting('powerxi.membership_id',true));
CREATE TABLE records (
  id uuid PRIMARY KEY,
  title text NOT NULL,
  body text NOT NULL,
  owner_id text NOT NULL DEFAULT current_setting('powerxi.membership_id',true),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE records ENABLE ROW LEVEL SECURITY;
CREATE POLICY records_read ON records FOR SELECT USING (current_setting('powerxi.membership_id',true) IS NOT NULL AND current_setting('powerxi.membership_id',true)<>'');
CREATE POLICY records_create ON records FOR INSERT WITH CHECK (owner_id=current_setting('powerxi.membership_id',true));
CREATE TABLE record_attachments (
  attachment_id uuid PRIMARY KEY,
  record_id uuid NOT NULL REFERENCES records(id),
  name text NOT NULL,
  owner_id text NOT NULL DEFAULT current_setting('powerxi.membership_id',true),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE record_attachments ENABLE ROW LEVEL SECURITY;
CREATE POLICY attachment_read ON record_attachments FOR SELECT USING (current_setting('powerxi.membership_id',true) IS NOT NULL AND current_setting('powerxi.membership_id',true)<>'');
CREATE POLICY attachment_create ON record_attachments FOR INSERT WITH CHECK (owner_id=current_setting('powerxi.membership_id',true));
