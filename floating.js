// 创建悬浮窗
function createFloatingWidget() {
  // 避免重复创建
  if (document.getElementById('tiktok-gmail-widget')) return;

  const widget = document.createElement('div');
  widget.id = 'tiktok-gmail-widget';
  widget.innerHTML = `
    <div id="tgf-header">
      🎯 Gmail Finder
      <span id="tgf-toggle">−</span>
    </div>
    <div id="tgf-body">
      <div id="tgf-status">扫描中...</div>
      <div id="tgf-emails"></div>
      <div id="tgf-saved-count">已保存：0 个</div>
      <button id="tgf-export">导出 CSV</button>
    </div>
  `;

  // 样式
  const style = document.createElement('style');
  style.textContent = `
    #tiktok-gmail-widget {
      position: fixed;
      bottom: 80px;
      right: 20px;
      width: 280px;
      background: white;
      border-radius: 12px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.15);
      z-index: 999999;
      font-family: -apple-system, sans-serif;
      font-size: 13px;
      overflow: hidden;
    }
    #tgf-header {
      background: #fe2c55;
      color: white;
      padding: 10px 14px;
      font-weight: 600;
      display: flex;
      justify-content: space-between;
      align-items: center;
      cursor: pointer;
    }
    #tgf-toggle {
      cursor: pointer;
      font-size: 16px;
      line-height: 1;
    }
    #tgf-body {
      padding: 12px 14px;
    }
    #tgf-status {
      color: #888;
      font-size: 12px;
      margin-bottom: 8px;
    }
    .tgf-email-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 6px 8px;
      background: #f7f7f7;
      border-radius: 6px;
      margin-bottom: 6px;
    }
    .tgf-email-text {
      font-size: 12px;
      color: #333;
      word-break: break-all;
      flex: 1;
      margin-right: 8px;
    }
    .tgf-save-btn {
      background: #fe2c55;
      color: white;
      border: none;
      border-radius: 4px;
      padding: 3px 8px;
      cursor: pointer;
      font-size: 11px;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .tgf-save-btn.saved {
      background: #ccc;
      cursor: default;
    }
    #tgf-saved-count {
      font-size: 11px;
      color: #888;
      margin: 8px 0 6px 0;
      border-top: 1px solid #eee;
      padding-top: 8px;
    }
    #tgf-export {
      width: 100%;
      padding: 7px;
      background: #333;
      color: white;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-size: 12px;
    }
    #tgf-export:hover {
      background: #555;
    }
    .tgf-empty {
      color: #bbb;
      font-size: 12px;
      text-align: center;
      padding: 8px 0;
    }
    #tgf-body.collapsed {
      display: none;
    }
  `;

  document.head.appendChild(style);
  document.body.appendChild(widget);

  // 折叠/展开
  document.getElementById('tgf-header').addEventListener('click', () => {
    const body = document.getElementById('tgf-body');
    const toggle = document.getElementById('tgf-toggle');
    body.classList.toggle('collapsed');
    toggle.textContent = body.classList.contains('collapsed') ? '+' : '−';
  });

  // 导出CSV
  document.getElementById('tgf-export').addEventListener('click', exportCSV);

  // 初始扫描
  scanEmails();
}

// 扫描邮箱
function scanEmails() {
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi;
  const bodyText = document.body.innerText;
  const matches = bodyText.match(emailRegex);
  const emails = matches ? [...new Set(matches)] : [];

  const statusEl = document.getElementById('tgf-status');
  const emailsEl = document.getElementById('tgf-emails');

  if (!statusEl || !emailsEl) return;

  if (emails.length === 0) {
    statusEl.textContent = '未发现邮箱地址';
    emailsEl.innerHTML = '<div class="tgf-empty">该达人未留邮箱</div>';
    return;
  }

  statusEl.textContent = `发现 ${emails.length} 个邮箱`;
  emailsEl.innerHTML = emails.map(email => `
    <div class="tgf-email-row">
      <span class="tgf-email-text">${email}</span>
      <button class="tgf-save-btn" data-email="${email}">保存</button>
    </div>
  `).join('');

  // 检查已保存状态
  chrome.storage.local.get(['savedEmails'], (result) => {
    const saved = result.savedEmails || [];
    document.querySelectorAll('.tgf-save-btn').forEach(btn => {
      if (saved.find(item => item.email === btn.dataset.email)) {
        btn.textContent = '已保存';
        btn.classList.add('saved');
      }
      btn.addEventListener('click', () => saveEmail(btn));
    });
  });
}

// 保存邮箱
function saveEmail(btn) {
  if (btn.classList.contains('saved')) return;
  const email = btn.dataset.email;
  const url = window.location.href;

  chrome.storage.local.get(['savedEmails'], (result) => {
    const saved = result.savedEmails || [];
    if (saved.find(item => item.email === email)) {
      btn.textContent = '已保存';
      btn.classList.add('saved');
      return;
    }
    saved.push({
      email,
      url,
      savedAt: new Date().toLocaleDateString('zh-CN')
    });
    chrome.storage.local.set({ savedEmails: saved }, () => {
      btn.textContent = '已保存';
      btn.classList.add('saved');
      updateSavedCount();
    });
  });
}

// 更新已保存数量
function updateSavedCount() {
  chrome.storage.local.get(['savedEmails'], (result) => {
    const saved = result.savedEmails || [];
    const el = document.getElementById('tgf-saved-count');
    if (el) el.textContent = `已保存：${saved.length} 个`;
  });
}

// 导出CSV
function exportCSV() {
  chrome.storage.local.get(['savedEmails'], (result) => {
    const saved = result.savedEmails || [];
    if (saved.length === 0) {
      alert('还没有保存任何邮箱');
      return;
    }
    const csv = '邮箱,TikTok主页,保存日期\n' +
      saved.map(item => `${item.email},${item.url},${item.savedAt}`).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `达人邮箱列表_${new Date().toLocaleDateString('zh-CN')}.csv`;
    a.click();
  });
}

// 页面加载完成后初始化
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', createFloatingWidget);
} else {
  createFloatingWidget();
}

// 监听页面跳转后重新扫描（TikTok是单页应用）
let lastUrl = location.href;
new MutationObserver(() => {
  if (location.href !== lastUrl) {
    lastUrl = location.href;
    setTimeout(() => {
      const old = document.getElementById('tiktok-gmail-widget');
      if (old) old.remove();
      createFloatingWidget();
      updateSavedCount();
    }, 2000);
  }
}).observe(document, { subtree: true, childList: true });