// ========== 主应用入口 ==========

document.addEventListener('DOMContentLoaded', async function() {
  // 1. 初始化 Supabase
  initSupabase();

  // 2. 检查登录状态
  if (checkLogin()) {
    showMain();
  } else {
    showLogin();
  }

  // 3. 如果需要 Supabase 且已配置
  if (supabase) {
    // 初始化名字
    initNames();

    // 加载对方状态
    await loadPartnerStatus();

    // 订阅对方状态变化
    subscribeToPartnerStatus();

    // 加载历史消息
    await loadMessages();

    // 订阅新消息
    subscribeToMessages();

    // 订阅反应变化
    subscribeToReactions();

    // 保存我的初始状态
    await saveStatusToServer();

    // 定时刷新对方状态（每分钟）
    setInterval(loadPartnerStatus, 60000);
  } else {
    // 离线模式：显示提示
    const container = document.getElementById('messagesContainer');
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.innerHTML = '<div class="empty-icon">🔧</div><p>请先配置 Supabase 数据库<br>编辑 js/config.js 文件</p>';
    container.insertBefore(empty, document.getElementById('messagesEnd'));
  }

  // 定期滚动到底部
  document.getElementById('chatArea').addEventListener('scroll', function() {
    // 暂存滚动状态，不做特殊处理
  });
});
