// ========== 情绪评价模块 ==========

const REACTIONS_TABLE = 'reactions';

// 事件委托：点击反应按钮
document.addEventListener('click', async function(e) {
  const btn = e.target.closest('.reaction-btn');
  if (!btn) return;

  const msgId = btn.dataset.msg;
  const reactionType = btn.dataset.type;

  await toggleReaction(msgId, reactionType, btn);
});

async function toggleReaction(msgId, type, btn) {
  if (!supabase) return;

  // 检查这个用户是否已经对该消息点了这个反应
  const { data: existing } = await supabase
    .from(REACTIONS_TABLE)
    .select('id')
    .eq('message_id', msgId)
    .eq('user_name', myName)
    .eq('reaction_type', type)
    .limit(1);

  if (existing && existing.length > 0) {
    // 取消反应
    await supabase
      .from(REACTIONS_TABLE)
      .delete()
      .eq('id', existing[0].id);

    btn.classList.remove('active');
  } else {
    // 添加反应
    await supabase
      .from(REACTIONS_TABLE)
      .insert({
        message_id: msgId,
        user_name: myName,
        reaction_type: type,
        created_at: new Date().toISOString(),
      });

    btn.classList.add('active');
    // 触发动画
    animateReaction(btn);
  }

  // 更新该消息的计数
  await updateReactionCounts(msgId);
  btn.blur();
}

// 简单的点击动画
function animateReaction(btn) {
  btn.style.transform = 'scale(1.3)';
  setTimeout(() => { btn.style.transform = 'scale(1)'; }, 150);
}

// 加载消息的所有反应计数
async function loadReactionCounts(msgId) {
  if (!supabase) return;

  const types = ['love', 'surprised', 'angry', 'sad'];
  for (const type of types) {
    const { count, error } = await supabase
      .from(REACTIONS_TABLE)
      .select('*', { count: 'exact', head: true })
      .eq('message_id', msgId)
      .eq('reaction_type', type);

    if (!error) {
      const countEl = document.querySelector(`[data-msg="${msgId}"][data-type="${type}"] .reaction-count`);
      if (countEl) {
        countEl.textContent = count || 0;
      }
    }

    // 检查当前用户是否已经点过
    const { data: myReaction } = await supabase
      .from(REACTIONS_TABLE)
      .select('id')
      .eq('message_id', msgId)
      .eq('user_name', myName)
      .eq('reaction_type', type)
      .limit(1);

    const btn = document.querySelector(`[data-msg="${msgId}"][data-type="${type}"]`);
    if (btn && myReaction && myReaction.length > 0) {
      btn.classList.add('active');
    } else if (btn) {
      btn.classList.remove('active');
    }
  }
}

// 实时更新某个消息的反应计数
async function updateReactionCounts(msgId) {
  if (!supabase) return;

  const types = ['love', 'surprised', 'angry', 'sad'];
  for (const type of types) {
    const { count, error } = await supabase
      .from(REACTIONS_TABLE)
      .select('*', { count: 'exact', head: true })
      .eq('message_id', msgId)
      .eq('reaction_type', type);

    if (!error) {
      const countEl = document.querySelector(`[data-msg="${msgId}"][data-type="${type}"] .reaction-count`);
      if (countEl) {
        countEl.textContent = count || 0;
      }
    }
  }
}

// 实时订阅他人新增的反应
function subscribeToReactions() {
  if (!supabase) return;

  supabase
    .channel('reactions-channel')
    .on('postgres_changes',
      { event: '*', schema: 'public', table: REACTIONS_TABLE },
      (payload) => {
        const reaction = payload.new || payload.old;
        if (reaction && reaction.message_id) {
          updateReactionCounts(reaction.message_id);
        }
      }
    )
    .subscribe();
}
