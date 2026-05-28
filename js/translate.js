// ========== 翻译模块 ==========

// 使用 MyMemory 免费翻译 API（无需 API Key）
// 每天限额约 5000 字符，对两人使用足够
const TRANSLATE_API = 'https://api.mymemory.translated.net/get';

// 语言代码映射
const LANG_MAP = { zh: 'zh-CN', 'zh-CN': 'zh-CN', en: 'en', ru: 'ru' };

// 语言名称
const LANG_NAME = { zh: '中文', en: 'English', ru: 'Русский' };

// 自动检测源语言
function detectLang(text) {
  // 简单检测：含中文字符 -> zh，含西里尔字母 -> ru，否则 en
  if (/[一-龥]/.test(text)) return 'zh-CN';
  if (/[а-яА-ЯёЁ]/.test(text)) return 'ru';
  return 'en';
}

// 执行翻译
async function translateText(text, targetLang) {
  const sourceLang = detectLang(text);

  // 如果源语言和目标语言相同，直接返回
  if (sourceLang === LANG_MAP[targetLang]) {
    return text;
  }

  const url = `${TRANSLATE_API}?q=${encodeURIComponent(text)}&langpair=${sourceLang}|${LANG_MAP[targetLang]}`;

  try {
    const resp = await fetch(url);
    const data = await resp.json();

    if (data.responseStatus === 200 && data.responseData.translatedText) {
      return data.responseData.translatedText;
    }

    // 如果直接翻译失败，尝试通过英语中转（适用于中-俄等不常见语言对）
    if (sourceLang !== 'en' && LANG_MAP[targetLang] !== 'en') {
      // 先翻成英文
      const enUrl = `${TRANSLATE_API}?q=${encodeURIComponent(text)}&langpair=${sourceLang}|en`;
      const enResp = await fetch(enUrl);
      const enData = await enResp.json();

      if (enData.responseStatus === 200 && enData.responseData.translatedText) {
        // 再翻成目标语言
        const finalUrl = `${TRANSLATE_API}?q=${encodeURIComponent(enData.responseData.translatedText)}&langpair=en|${LANG_MAP[targetLang]}`;
        const finalResp = await fetch(finalUrl);
        const finalData = await finalResp.json();

        if (finalData.responseStatus === 200 && finalData.responseData.translatedText) {
          return finalData.responseData.translatedText;
        }
      }
    }

    showToast('翻译失败，请稍后重试');
    return null;
  } catch (e) {
    console.error('翻译出错:', e);
    showToast('翻译服务不可用');
    return null;
  }
}

// 事件委托：消息上的翻译按钮和翻译目标按钮
document.addEventListener('click', async function(e) {
  // 消息上的翻译按钮
  if (e.target.classList.contains('translate-btn')) {
    const msgId = e.target.dataset.msg;
    const targetLang = e.target.dataset.lang;
    const bubble = document.querySelector(`[data-msg-id="${msgId}"]`);
    if (!bubble) return;

    const contentEl = bubble.querySelector('.message-content');
    if (!contentEl) return;

    const originalText = contentEl.textContent.trim();
    if (!originalText) return;

    const transDiv = document.getElementById('trans-' + msgId);
    if (!transDiv) return;

    transDiv.querySelector('.trans-lang').textContent = '翻译中...';
    transDiv.querySelector('.trans-content').textContent = '';
    transDiv.classList.add('show');

    const result = await translateText(originalText, targetLang);
    if (result) {
      transDiv.querySelector('.trans-lang').textContent = LANG_NAME[targetLang] + '：';
      transDiv.querySelector('.trans-content').textContent = result;
    } else {
      transDiv.classList.remove('show');
    }

    e.target.blur();
  }

  // 输入区翻译目标按钮（翻译输入框内容到目标语言，方便对方阅读）
  if (e.target.classList.contains('translate-lang-btn')) {
    const targetLang = e.target.dataset.lang;
    const input = document.getElementById('textInput');
    const text = input.value.trim();
    if (!text) return;

    e.target.textContent = '...';
    e.target.disabled = true;

    const result = await translateText(text, targetLang);
    e.target.textContent = LANG_NAME[targetLang];
    e.target.disabled = false;

    if (result) {
      // 把翻译结果追加到输入框（或替换）
      if (confirm(`翻译结果（${LANG_NAME[targetLang]}）：\n\n${result}\n\n要替换输入框内容吗？`)) {
        input.value = result;
      }
    }
  }
});
