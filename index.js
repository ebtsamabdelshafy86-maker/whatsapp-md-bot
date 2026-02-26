const { default: makeWASocket, useMultiFileAuthState, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys')
const P = require('pino')
const qrcode = require('qrcode-terminal')
const fs = require('fs')

const config = JSON.parse(fs.readFileSync('./config.json'))
global.config = config

global.botStatus = "OFFLINE"
global.groupCount = 0
global.sock = null

// 📂 Cache للأوامر - Global عشان الويب
global.commandsCache = {}
try {
    global.commandsCache = JSON.parse(fs.readFileSync('./commands.json'))
} catch {
    global.commandsCache = {}
}

// 🛡️ نظام منع السبام
let cooldown = {}

async function startBot() {

    const { state, saveCreds } = await useMultiFileAuthState('auth')
    const { version } = await fetchLatestBaileysVersion()

    const sock = makeWASocket({
        version,
        logger: P({ level: 'silent' }),
        auth: state
    })

    global.sock = sock

    sock.ev.on('creds.update', saveCreds)

    sock.ev.on('connection.update', async (update) => {
        const { connection, qr } = update

        if (qr) qrcode.generate(qr, { small: true })

        if (connection === 'open') {
            global.botStatus = "ONLINE"
            const groups = await sock.groupFetchAllParticipating()
            global.groupCount = Object.keys(groups).length
            console.log("✅ BOT ONLINE")
        }

        if (connection === 'close') {
            global.botStatus = "OFFLINE"
            console.log("❌ BOT OFFLINE")
        }
    })

    sock.ev.on('groups.update', async () => {
        const groups = await sock.groupFetchAllParticipating()
        global.groupCount = Object.keys(groups).length
    })

    sock.ev.on('messages.upsert', async ({ messages }) => {

        const msg = messages[0]
        if (!msg.message) return
        if (msg.key.fromMe) return

        const from = msg.key.remoteJid
        const sender = (msg.key.participant || from).split("@")[0]
        const text = msg.message.conversation || msg.message.extendedTextMessage?.text
        if (!text) return

        if (cooldown[sender] && Date.now() - cooldown[sender] < 2000) return
        cooldown[sender] = Date.now()

        const cleanText = text.trim().toLowerCase()

        // 🏗️ بناء
        if (cleanText.startsWith(config.prefix + "بناء")) {
            if (!sender.includes(config.owner)) {
                return sock.sendMessage(from, { text: "❌ للمطور فقط" })
            }

            const request = text.slice((config.prefix + "بناء ").length).trim()
            const parts = request.split("=");
            
            if (parts.length === 2) {
                const cmd = parts[0].trim().toLowerCase()
                const response = parts[1].trim()

                global.commandsCache[cmd] = response
                fs.writeFileSync('./commands.json', JSON.stringify(global.commandsCache, null, 2))

                return sock.sendMessage(from, {
                    text: `╭━━━🏗️ 𝗕𝗨𝗜𝗟𝗗 🏗️━━━╮\n┃ ✅ ${cmd}\n╰━━━━━━━━━━╯`
                })
            }
        }

        // 💻 كود
        if (cleanText.startsWith(config.prefix + "كود")) {
            if (!sender.includes(config.owner)) {
                return sock.sendMessage(from, { text: "❌ للمطور فقط" })
            }

            const code = text.slice((config.prefix + "كود ").length)
            const lines = code.split('\n')
            let added = 0

            for (const line of lines) {
                const match = line.match(/^(\.[^\s=]+)\s*=\s*(.+)$/)
                if (match) {
                    const cmd = match[1].trim().toLowerCase()
                    const response = match[2].trim()
                    global.commandsCache[cmd] = response
                    added++
                }
            }

            fs.writeFileSync('./commands.json', JSON.stringify(global.commandsCache, null, 2))

            return sock.sendMessage(from, {
                text: `╭━━━💻 𝗖𝗢𝗗𝗘 💻━━━╮\n┃ ✅ ${added} أمر\n╰━━━━━━━━━━╯`
            })
        }

        // 👑 مطور
        if (cleanText === config.prefix + "مطور") {
            return sock.sendMessage(from, {
                text: `╭━━━👑 𝗗𝗘𝗩 👑━━━╮\n┃ 👤 عمر\n┃ 📱 ${config.owner}\n╰━━━━━━━━━━╯`
            })
        }

        // 🗑️ م
        if (cleanText === config.prefix + "م") {
            if (!sender.includes(config.owner)) {
                return sock.sendMessage(from, { text: "❌ للمطور فقط" })
            }

            global.commandsCache = {}
            fs.writeFileSync('./commands.json', JSON.stringify({}, null, 2))

            return sock.sendMessage(from, {
                text: `╭━━━🗑️ 𝗖𝗟𝗘𝗔𝗥 🗑️━━━╮\n┃ ✅ تم المسح\n╰━━━━━━━━━━╯`
            })
        }

        // 📜 اوامر
        if (cleanText === config.prefix + "اوامر") {
            const list = Object.keys(global.commandsCache).join("\n") || "لا يوجد"
            return sock.sendMessage(from, {
                text: `╭━━━📜 𝗖𝗠𝗗𝗦 📜━━━╮\n${list}\n╰━━━━━━━━━━╯`
            })
        }

        // 👑 تنفيذ الأوامر المحفوظة
        if (global.commandsCache[cleanText]) {
            return sock.sendMessage(from, { text: global.commandsCache[cleanText] })
        }

    })

}

startBot()
require('./web/server')

