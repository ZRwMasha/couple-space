// ========== 聊天/留言模块 ==========

const MESSAGES_TABLE = 'messages';
const MESSAGE_TYPES = { TEXT: 'text', VIDEO_LINK: 'video_link', VIDEO_UPLOAD: 'video_upload' };
const STORAGE_BUCKET = 'videos';

// 标签页切换
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', function() {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.input-panel').forEach(p => p.classList.remove('active'));
    this.classList.add('active');
    const tab = this.dataset.tab;
    if (tab === 'text') document.getElementById('textPanel').classList.add('active');
    if (tab === 'video-link') document.getElementById('videoLinkPanel').classList.add('active');
    if (tab === 'video-upload') document.getElementById('videoUploadPanel').classList.add('active');
  });
});

// ===== 发送文字消息 =====
document.getElementById('sendTextBtn').addEventListener('click', sendTextMessage);
document.getElementById('textInput').addEventListener('keydown', function(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendTextMessage();
  }
});

async function sendTextMessage() {
  const input = document.getElementById('textInput');
  const content = input.value.trim();
  if (!content || !supabase) return;

  const btn = document.getElementById('sendTextBtn');
  btn.disabled = true;

  const { error } = await supabase.from(MESSAGES_TABLE).insert({
    content: content,
    type: MESSAGE_TYPES.TEXT,
    sender: myName,
    created_at: new Date().toISOString(),
  });

  btn.disabled = false;
  if (error) {
    showToast('发送失败: ' + error.message);
    return;
  }
  input.value = '';
  input.focus();
}

// ===== 发送视频链接 =====
document.getElementById('sendLinkBtn').addEventListener('click', async function() {
  const input = document.getElementById('videoLinkInput');
  const url = input.value.trim();
  if (!url || !supabase) return;

  const btn = document.getElementById('sendLinkBtn');
  btn.disabled = true;

  const { error } = await supabase.from(MESSAGES_TABLE).insert({
    content: url,
    type: MESSAGE_TYPES.VIDEO_LINK,
    sender: myName,
    created_at: new Date().toISOString(),
  });

  btn.disabled = false;
  if (error) {
    showToast('分享失败: ' + error.message);
    return;
  }
  input.value = '';
});

// ===== 上传视频 =====
document.getElementById('uploadBtn').addEventListener('click', async function() {
  const fileInput = document.getElementById('videoFileInput');
  const file = fileInput.files[0];
  if (!file || !supabase) return;

  if (file.size > 50 * 1024 * 1024) {
    showToast('文件太大，最大支持 50MB');
    return;
  }

  const btn = document.getElementById('uploadBtn');
  const progress = document.getElementById('uploadProgress');
  btn.disabled = true;
  progress.classList.add('show');
  progress.value = 0;

  const fileName = `${Date.now()}_${file.name}`;

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(fileName, file, {
      cacheControl: '3600',
      upsert: false,
    });

  btn.disabled = false;
  progress.classList.remove('show');

  if (error) {
    showToast('上传失败: ' + error.message);
    return;
  }

  const { data: urlData } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(fileName);

  await supabase.from(MESSAGES_TABLE).insert({
    content: urlData.publicUrl,
    type: MESSAGE_TYPES.VIDEO_UPLOAD,
    sender: myName,
    file_name: file.name,
    created_at: new Date().toISOString(),
  });

  fileInput.value = '';
});

// ===== 加载历史消息 =====
async function loadMessages() {
  if (!supabase) return;

  const { data, error } = await supabase
    .from(MESSAGES_TABLE)
    .select('*')
    .order('created_at', { ascending: true })
    .limit(200);

  if (error) {
    console.error('加载消息失败:', error);
    return;
  }

  const container = document.getElementById('messagesContainer');
  // 清空现有消息（保留 messagesEnd 锚点）
  container.querySelectorAll('.message-bubble, .typing-indicator, .empty-state').forEach(el => el.remove());

  if (!data || data.length === 0) {
    const emptyDiv = document.createElement('div');
    emptyDiv.className = 'empty-state';
    emptyDiv.innerHTML = '<div class="empty-icon">💛</div><p>还没有任何消息<br>开始你们的第一次对话吧</p>';
    container.insertBefore(emptyDiv, document.getElementById('messagesEnd'));
    return;
  }

  data.forEach(msg => addMessageToUI(msg, false));
  scrollToBottom();
}

// ===== 实时订阅新消息 =====
function subscribeToMessages() {
  if (!supabase) return;

  supabase
    .channel('messages-channel')
    .on('postgres_changes',
      { event: 'INSERT', schema: 'public', table: MESSAGES_TABLE },
      (payload) => {
        const msg = payload.new;
        // 避免重复显示（自己发的消息已通过UI添加，但INSERT事件仍会触发）
        if (msg.sender !== myName) {
          addMessageToUI(msg, true);
        }
      }
    )
    .subscribe();
}

// ===== 视频嵌入 =====
function getVideoEmbed(url) {
  let embedHTML = '';

  // YouTube
  const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/);
  if (ytMatch) {
    embedHTML = `<div class="video-embed"><iframe src="https://www.youtube.com/embed/${ytMatch[1]}" allowfullscreen></iframe></div>`;
    return embedHTML;
  }

  // Bilibili
  const biliMatch = url.match(/(?:bilibili\.com\/video\/|b23\.tv\/)([a-zA-Z0-9]+)/);
  if (biliMatch) {
    embedHTML = `<div class="video-embed"><iframe src="https://player.bilibili.com/player.html?bvid=${biliMatch[1]}&page=1" allowfullscreen></iframe></div>`;
    return embedHTML;
  }

  return '';
}

// ===== 渲染消息到界面 =====
function addMessageToUI(msg, scrollDown) {
  const container = document.getElementById('messagesContainer');
  const messagesEnd = document.getElementById('messagesEnd');

  // 移除空状态
  const empty = container.querySelector('.empty-state');
  if (empty) empty.remove();

  const isMine = msg.sender === myName;
  const bubble = document.createElement('div');
  bubble.className = `message-bubble ${isMine ? 'message-mine' : 'message-partner'}`;
  bubble.dataset.msgId = msg.id;

  const time = new Date(msg.created_at).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });

  let contentHTML = '';
  if (msg.type === MESSAGE_TYPES.TEXT) {
    contentHTML = `<div class="message-content">${escapeHtml(msg.content)}</div>`;
  } else if (msg.type === MESSAGE_TYPES.VIDEO_LINK) {
    const embed = getVideoEmbed(msg.content);
    contentHTML = `
      <div class="message-content">📹 分享了一个视频</div>
      ${embed}
      <div class="message-video-link">
        <a href="${escapeHtml(msg.content)}" target="_blank" rel="noopener">🔗 ${escapeHtml(msg.content)}</a>
      </div>`;
  } else if (msg.type === MESSAGE_TYPES.VIDEO_UPLOAD) {
    const isMov = msg.file_name && msg.file_name.toLowerCase().endsWith('.mov');
    contentHTML = `
      <div class="message-content">📹 上传了视频${msg.file_name ? '：' + escapeHtml(msg.file_name) : ''}</div>
      <div class="message-video-upload">
        <video controls preload="metadata" src="${escapeHtml(msg.content)}#t=0.1"></video>
        <a class="download-btn" href="${escapeHtml(msg.content)}" download target="_blank">下载视频</a>
      </div>`;
  }

  bubble.innerHTML = `
    <div class="message-header">
      <span class="message-sender">${isMine ? '我' : escapeHtml(msg.sender)}</span>
      <span class="message-time">${time}</span>
    </div>
    ${contentHTML}
    <div class="reactions-row">
      <button class="reaction-btn" data-type="love" data-msg="${msg.id}">❤️ <span class="reaction-count">0</span></button>
      <button class="reaction-btn" data-type="surprised" data-msg="${msg.id}">😲 <span class="reaction-count">0</span></button>
      <button class="reaction-btn" data-type="angry" data-msg="${msg.id}">😠 <span class="reaction-count">0</span></button>
      <button class="reaction-btn" data-type="sad" data-msg="${msg.id}">😢 <span class="reaction-count">0</span></button>
    </div>
    <div class="translate-actions">
      <button class="translate-btn" data-lang="zh" data-msg="${msg.id}">译：中文</button>
      <button class="translate-btn" data-lang="en" data-msg="${msg.id}">译：English</button>
      <button class="translate-btn" data-lang="ru" data-msg="${msg.id}">译：Русский</button>
    </div>
    <div class="translated-text" id="trans-${msg.id}">
      <div class="trans-lang"></div>
      <div class="trans-content"></div>
    </div>
  `;

  container.insertBefore(bubble, messagesEnd);

  if (scrollDown) {
    scrollToBottom();
  }

  // 加载已有的反应计数
  loadReactionCounts(msg.id);
}

function scrollToBottom() {
  const chatArea = document.getElementById('chatArea');
  setTimeout(() => {
    chatArea.scrollTop = chatArea.scrollHeight;
  }, 100);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function showToast(msg) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2500);
}
