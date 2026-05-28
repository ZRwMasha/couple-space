// Supabase 配置
// 部署前请替换为你的 Supabase 项目信息
const SUPABASE_CONFIG = {
  url: 'YOUR_SUPABASE_URL',       // 例如: https://xxxxx.supabase.co
  key: 'YOUR_SUPABASE_ANON_KEY',  // 例如: eyJhbGciOiJIUzI1...
};

// 管理员密码（部署前自行修改）
const SITE_PASSWORD = 'ourlove123';

// 当前用户昵称（本地保存，两人各自在首次使用时设置）
const MY_NAME = localStorage.getItem('my_name') || '我';

// Supabase 客户端实例（在 config 中初始化，供其他模块使用）
let supabase = null;

function initSupabase() {
  if (SUPABASE_CONFIG.url === 'YOUR_SUPABASE_URL') {
    console.warn('Supabase 尚未配置，请在 js/config.js 中填入你的 Supabase URL 和 Key');
    return null;
  }
  try {
    supabase = window.supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.key);
    return supabase;
  } catch (e) {
    console.error('Supabase 初始化失败:', e);
    return null;
  }
}
