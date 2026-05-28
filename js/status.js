// ========== 状态栏模块 ==========

const STATUS_EMOJI = {
  online: '🟢 在线',
  working: '💼 工作中',
  studying: '📚 学习中',
  resting: '☕ 休息中',
  outside: '🚶 外出',
  sleeping: '💤 睡觉',
  missing: '💕 想你',
};

let myStatus = localStorage.getItem('my_status') || 'online';
let partnerName = localStorage.getItem('partner_name') || '女朋友';
let myName = localStorage.getItem('my_name') || '我';

// 初始化名字（首次使用时弹出）
function initNames() {
  if (!localStorage.getItem('my_name')) {
    const name = prompt('请设置你的昵称（对方会看到）：', '');
    if (name && name.trim()) {
      myName = name.trim();
      localStorage.setItem('my_name', myName);
    }
  }
  if (!localStorage.getItem('partner_name')) {
    const name = prompt('请设置对方的昵称：', '女朋友');
    if (name && name.trim()) {
      partnerName = name.trim();
      localStorage.setItem('partner_name', partnerName);
    }
  }
  updateStatusDisplay();
}

// 状态选择器
document.getElementById('myStatusSelect').value = myStatus;
document.getElementById('myStatusSelect').addEventListener('change', function() {
  myStatus = this.value;
  localStorage.setItem('my_status', myStatus);
  saveStatusToServer();
});

function updateStatusDisplay() {
  document.getElementById('partnerName').textContent = partnerName;
  document.getElementById('myStatusSelect').value = myStatus;
}

// 从服务器加载对方状态
async function loadPartnerStatus() {
  if (!supabase) return;
  const { data, error } = await supabase
    .from('user_status')
    .select('*')
    .neq('user_name', myName)
    .order('updated_at', { ascending: false })
    .limit(1);
  if (error) {
    console.error('加载状态失败:', error);
    return;
  }
  if (data && data.length > 0) {
    const partner = data[0];
    if (partner.user_name && partner.user_name !== partnerName) {
      partnerName = partner.user_name;
      localStorage.setItem('partner_name', partnerName);
      document.getElementById('partnerName').textContent = partnerName;
    }
    document.getElementById('partnerStatus').textContent = STATUS_EMOJI[partner.status] || '🟢 在线';
    if (partner.user_name) {
      document.getElementById('partnerName').textContent = partner.user_name;
    }
  }
}

// 保存我的状态到服务器
async function saveStatusToServer() {
  if (!supabase) return;
  // 使用 upsert：如果该用户已有记录则更新，否则插入
  const { data: existing } = await supabase
    .from('user_status')
    .select('id')
    .eq('user_name', myName)
    .limit(1);

  if (existing && existing.length > 0) {
    await supabase
      .from('user_status')
      .update({ status: myStatus, updated_at: new Date().toISOString() })
      .eq('user_name', myName);
  } else {
    await supabase
      .from('user_status')
      .insert({ user_name: myName, status: myStatus, updated_at: new Date().toISOString() });
  }
}

// 实时订阅对方状态变化
function subscribeToPartnerStatus() {
  if (!supabase) return;
  supabase
    .channel('status-changes')
    .on('postgres_changes',
      { event: '*', schema: 'public', table: 'user_status' },
      (payload) => {
        const status = payload.new;
        if (status && status.user_name !== myName) {
          document.getElementById('partnerStatus').textContent = STATUS_EMOJI[status.status] || '🟢 在线';
          if (status.user_name !== partnerName) {
            partnerName = status.user_name;
            localStorage.setItem('partner_name', partnerName);
            document.getElementById('partnerName').textContent = partnerName;
          }
        }
      }
    )
    .subscribe();
}
