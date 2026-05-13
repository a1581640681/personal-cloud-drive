-- 1. 创建 user_files 表
CREATE TABLE IF NOT EXISTS user_files (
  id          BIGSERIAL PRIMARY KEY,
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  file_name   TEXT NOT NULL,
  file_size   BIGINT NOT NULL DEFAULT 0,
  file_type   TEXT NOT NULL DEFAULT 'application/octet-stream',
  storage_path TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. 索引
CREATE INDEX IF NOT EXISTS idx_user_files_user_id ON user_files(user_id);
CREATE INDEX IF NOT EXISTS idx_user_files_created_at ON user_files(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_files_user_created ON user_files(user_id, created_at DESC);

-- 3. 开启 RLS
ALTER TABLE user_files ENABLE ROW LEVEL SECURITY;

-- 4. RLS 策略
CREATE POLICY "Users can view own files" ON user_files FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own files" ON user_files FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own files" ON user_files FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Users can update own files" ON user_files FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ====================================================
-- Storage Bucket 创建步骤（在 Supabase Dashboard 中操作）
-- ====================================================
-- 1. Supabase Dashboard > Storage > Create bucket
-- 2. Name: user_documents, 取消勾选 Public bucket
-- 3. 进入该 bucket > Policies, 添加 3 条策略:
--
-- SELECT 策略:  (auth.uid())::text = (storage.foldername(name))[1]
-- INSERT 策略:  (auth.uid())::text = (storage.foldername(name))[1]
-- DELETE 策略:  (auth.uid())::text = (storage.foldername(name))[1]
