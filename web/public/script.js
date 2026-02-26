// 🔔 Toast Function
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// 📊 Refresh Status
async function refreshStatus() {
    try {
        const res = await fetch('/status');
        const data = await res.json();
        
        document.getElementById('statusText').textContent = data.status;
        document.getElementById('statusText').className = `status-value ${data.status === 'ONLINE' ? 'online' : 'offline'}`;
        document.getElementById('groupsCount').textContent = data.groups;
        document.getElementById('ownerNum').textContent = data.owner;
        document.getElementById('botNum').textContent = data.bot;
    } catch (err) {
        showToast('❌ فشل تحديث الحالة', 'error');
    }
}

// 👑 Change Owner
async function changeOwner() {
    const owner = document.getElementById('ownerInput').value;
    if (!owner) return showToast('❌ أدخل رقم المطور', 'error');

    try {
        const res = await fetch('/owner', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ owner })
        });
        const data = await res.json();
        showToast(data.message, data.success ? 'success' : 'error');
        if (data.success) refreshStatus();
    } catch (err) {
        showToast('❌ فشل التغيير', 'error');
    }
}

// ➕ Add Command
async function addCommand() {
    const cmd = document.getElementById('cmdInput').value;
    const response = document.getElementById('resInput').value;
    
    if (!cmd || !response) return showToast('❌ أكمل جميع الحقول', 'error');

    try {
        const res = await fetch('/addcmd', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ cmd, response })
        });
        const data = await res.json();
        showToast(data.message, data.success ? 'success' : 'error');
        
        if (data.success) {
            document.getElementById('cmdInput').value = '';
            document.getElementById('resInput').value = '';
            loadCommands();
        }
    } catch (err) {
        showToast('❌ فشل الإضافة', 'error');
    }
}

// 📜 Load Commands
async function loadCommands() {
    try {
        const res = await fetch('/commands');
        const commands = await res.json();
        const list = document.getElementById('commandsList');
        const keys = Object.keys(commands);
        
        document.getElementById('cmdCount').textContent = `(${keys.length})`;
        
        if (keys.length === 0) {
            list.innerHTML = '<div style="text-align: center; color: #666; padding: 20px;">لا توجد أوامر</div>';
            return;
        }

        list.innerHTML = keys.map(cmd => `
            <div class="command-item">
                <div>
                    <div class="cmd-name">${cmd}</div>
                    <div class="cmd-response">${commands[cmd]}</div>
                </div>
                <button class="delete-btn" onclick="deleteCommand('${cmd}')">🗑️</button>
            </div>
        `).join('');
    } catch (err) {
        showToast('❌ فشل تحميل الأوامر', 'error');
    }
}

// 🗑️ Delete Command
async function deleteCommand(cmd) {
    try {
        const res = await fetch('/delcmd', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ cmd })
        });
        const data = await res.json();
        showToast(data.message, data.success ? 'success' : 'error');
        if (data.success) loadCommands();
    } catch (err) {
        showToast('❌ فشل الحذف', 'error');
    }
}

// 🗑️ Clear All
async function clearAll() {
    if (!confirm('⚠️ هل أنت متأكد من مسح جميع الأوامر؟')) return;

    try {
        const res = await fetch('/delcmd', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ cmd: '__ALL__' })
        });
        const data = await res.json();
        showToast(data.message, data.success ? 'success' : 'error');
        if (data.success) loadCommands();
    } catch (err) {
        showToast('❌ فشل المسح', 'error');
    }
}

// 📤 Send Message
async function sendMessage() {
    const to = document.getElementById('sendTo').value;
    const message = document.getElementById('sendMsg').value;
    
    if (!to || !message) return showToast('❌ أكمل جميع الحقول', 'error');

    try {
        const res = await fetch('/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ to, message })
        });
        const data = await res.json();
        showToast(data.message, data.success ? 'success' : 'error');
        
        if (data.success) {
            document.getElementById('sendMsg').value = '';
        }
    } catch (err) {
        showToast('❌ فشل الإرسال', 'error');
    }
}

// 🚀 Initial Load
refreshStatus();
loadCommands();

// 🔄 Auto Refresh
setInterval(refreshStatus, 10000);

