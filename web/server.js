const express = require('express')
const fs = require('fs')
const bodyParser = require('body-parser')

const app = express()
app.use(bodyParser.json())
app.use(express.static('web/public'))

// 📊 حالة البوت - من المتغيرات العامة
app.get('/status', (req, res) => {
    const config = JSON.parse(fs.readFileSync('./config.json'))
    res.json({
        status: global.botStatus || "OFFLINE",
        groups: global.groupCount || 0,
        owner: config.owner,
        bot: config.botNumber,
        uptime: process.uptime()
    })
})

// 👑 تغيير المطور
app.post('/owner', (req, res) => {
    try {
        const data = JSON.parse(fs.readFileSync('./config.json'))
        data.owner = req.body.owner
        fs.writeFileSync('./config.json', JSON.stringify(data, null, 2))
        
        // تحديث فوري للـ cache لو موجود
        if (global.config) global.config.owner = req.body.owner
        
        res.json({ success: true, message: "✅ تم تغيير رقم المطور" })
    } catch (err) {
        res.status(500).json({ success: false, error: err.message })
    }
})

// ➕ إضافة أمر من الويب
app.post('/addcmd', (req, res) => {
    try {
        const { cmd, response } = req.body
        
        if (!cmd || !response) {
            return res.status(400).json({ success: false, message: "❌ الأمر والرد مطلوبين" })
        }

        // تحديث الـ Cache مباشرة
        if (global.commandsCache) {
            global.commandsCache[cmd] = response
        }

        // حفظ في الملف
        fs.writeFileSync('./commands.json', JSON.stringify(global.commandsCache || { [cmd]: response }, null, 2))
        
        res.json({ success: true, message: `✅ تم إضافة الأمر ${cmd}` })
    } catch (err) {
        res.status(500).json({ success: false, error: err.message })
    }
})

// 🗑️ حذف أمر من الويب
app.post('/delcmd', (req, res) => {
    try {
        const { cmd } = req.body
        
        if (!cmd) {
            return res.status(400).json({ success: false, message: "❌ الأمر مطلوب" })
        }

        // حذف من الـ Cache
        if (global.commandsCache && global.commandsCache[cmd]) {
            delete global.commandsCache[cmd]
        }

        // حفظ التحديثات
        fs.writeFileSync('./commands.json', JSON.stringify(global.commandsCache || {}, null, 2))
        
        res.json({ success: true, message: `✅ تم حذف الأمر ${cmd}` })
    } catch (err) {
        res.status(500).json({ success: false, error: err.message })
    }
})

// 📜 عرض جميع الأوامر
app.get('/commands', (req, res) => {
    res.json(global.commandsCache || {})
})

// 📤 إرسال رسالة من الويب للجروب
app.post('/send', async (req, res) => {
    try {
        const { to, message } = req.body
        
        if (!global.sock) {
            return res.status(500).json({ success: false, message: "❌ البوت غير متصل" })
        }

        await global.sock.sendMessage(to, { text: message })
        res.json({ success: true, message: "✅ تم الإرسال" })
    } catch (err) {
        res.status(500).json({ success: false, error: err.message })
    }
})

// 👥 قائمة الجروبات
app.get('/groups', async (req, res) => {
    try {
        if (!global.sock) {
            return res.json({ success: false, message: "❌ البوت غير متصل" })
        }

        const groups = await global.sock.groupFetchAllParticipating()
        const list = Object.entries(groups).map(([id, data]) => ({
            id,
            name: data.subject,
            participants: data.participants.length
        }))

        res.json({ success: true, groups: list })
    } catch (err) {
        res.status(500).json({ success: false, error: err.message })
    }
})

app.listen(3000, () => console.log("🌐 Dashboard http://localhost:3000"))

