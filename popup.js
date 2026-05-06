// 加载已保存的邮件列表
function loadSaved() {
  chrome.storage.local.get(['savedEmails'], (result) => {
    const saved = result.savedEmails || [];
    document.getElementById('saved-count').textContent = saved.length;
    const savedDiv = document.getElementById('saved-emails');
    if (saved.length === 0) {
      savedDiv.innerHTML = '<div class="empty">还没有保存任何达人</div>';
    } else {
      savedDiv.innerHTML = saved.map(item => `
        <div class="saved-email">
          <span>${item.email}</span>
          <span style="color:#bbb;font-size:11px">${item.url}</span>
        </div>
      `).join('');
    }
  });
}

// 扫描当前页面
function scanPage() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    if (!tab.url.includes('tiktok.com')) {
      document.getElementById('status').textContent = '请在TikTok达人主页使用';
      document.getElementById('email-list').innerHTML = '';
      return;
    }

    chrome.tabs.sendMessage(tab.id, { action: 'findGmail' }, (response) => {
      const emailList = document.getElementById('email-list');
      
      if (!response || response.emails.length === 0) {
        document.getElementById('status').textContent = '未发现Gmail地址';
        emailList.innerHTML = '<div class="empty">该达人主页未留Gmail</div>';
        return;
      }

      document.getElementById('status').textContent = 
        `发现 ${response.emails.length} 个Gmail地址`;
      
      emailList.innerHTML = response.emails.map(email => `
        <div class="email-item">
          <span>${email}</span>
          <button class="save-btn" data-email="${email}" data-url="${tab.url}">
            保存
          </button>
        </div>
      `).join('');

      // 绑定保存按钮
      document.querySelectorAll('.save-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const email = btn.dataset.email;
          const url = tab.url;
          
          chrome.storage.local.get(['savedEmails'], (result) => {
            const saved = result.savedEmails || [];
            
            // 检查是否已保存
            if (saved.find(item => item.email === email)) {
              btn.textContent = '已保存';
              btn.classList.add('saved');
              return;
            }
            
            saved.push({ 
              email: email, 
              url: url,
              savedAt: new Date().toLocaleDateString('zh-CN')
            });
            
            chrome.storage.local.set({ savedEmails: saved }, () => {
              btn.textContent = '已保存';
              btn.classList.add('saved');
              loadSaved();
            });
          });
        });
      });
    });
  });
}

// 导出CSV
document.getElementById('export-btn').addEventListener('click', () => {
  chrome.storage.local.get(['savedEmails'], (result) => {
    const saved = result.savedEmails || [];
    if (saved.length === 0) {
      alert('还没有保存任何Gmail，请先浏览达人主页并保存');
      return;
    }
    
    const csv = 'Gmail,TikTok主页,保存日期\n' + 
      saved.map(item => 
        `${item.email},${item.url},${item.savedAt}`
      ).join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `达人Gmail列表_${new Date().toLocaleDateString('zh-CN')}.csv`;
    a.click();
  });
});

// 初始化
scanPage();
loadSaved();