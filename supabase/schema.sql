-- ============================================
-- 情侣共享空间 - Supabase 数据库建表脚本
-- 在 Supabase SQL Editor 中执行此脚本
-- ============================================

-- 1. 消息表
CREATE TABLE IF NOT EXISTS messages (
  id BIGSERIAL PRIMARY KEY,
  content TEXT NOT NULL,
  type VARCHAR(20) NOT NULL DEFAULT 'text',  -- text | video_link | video_upload
  sender VARCHAR(100) NOT NULL,
  file_name VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 启用实时订阅
ALTER TABLE messages REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE messages;

-- 消息索引
CREATE INDEX idx_messages_created_at ON messages(created_at DESC);

-- 2. 反应表
CREATE TABLE IF NOT EXISTS reactions (
  id BIGSERIAL PRIMARY KEY,
  message_id BIGINT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  user_name VARCHAR(100) NOT NULL,
  reaction_type VARCHAR(20) NOT NULL,  -- love | angry | sad
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(message_id, user_name, reaction_type)
);

ALTER TABLE reactions REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE reactions;

CREATE INDEX idx_reactions_message_id ON reactions(message_id);

-- 3. 用户状态表
CREATE TABLE IF NOT EXISTS user_status (
  id BIGSERIAL PRIMARY KEY,
  user_name VARCHAR(100) NOT NULL UNIQUE,
  status VARCHAR(20) NOT NULL DEFAULT 'online',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE user_status REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE user_status;

-- 4. 存储桶（手动在 Supabase Dashboard > Storage 创建，或执行以下语句）
-- 注意：存储桶创建需要在 Supabase Dashboard > Storage 中手动操作
-- 存储桶名称：videos
-- 权限：public（允许公开读取下载）


-- ========== 可选：自动清理旧上传 ==========
-- 如需限制存储空间，可以定期清理旧视频
-- 以下 SQL 可配合 pg_cron 或其他定时任务使用：
-- DELETE FROM messages WHERE type = 'video_upload' AND created_at < NOW() - INTERVAL '30 days';
