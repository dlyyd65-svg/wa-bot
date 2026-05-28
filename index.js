const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');

const phoneNumber = "62xxxxxxxxxx"; // GANTI DENGAN NOMOR LU PAKE 62

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('./session');

    const sock = makeWASocket({
        auth: state,
        logger: pino({ level: 'silent' }),
        browser: ['Ubuntu', 'Chrome', '20.0.04'],
        printQRInTerminal: false // gak pake QR
    });

    if (!sock.authState.creds.registered) {
        await new Promise(r => setTimeout(r, 2000));
        const code = await sock.requestPairingCode(phoneNumber);
        console.log(`\nKODE PAIRING LU: ${code}\n`);
        console.log('Buka WA > Perangkat Tertaut > Tautkan Perangkat > Masukkan kode di atas');
    }

    sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
        if (connection === 'close') {
            const reason = lastDisconnect?.error?.output?.statusCode;
            console.log('Koneksi putus. Reason:', reason);
            if (reason!== DisconnectReason.loggedOut) startBot();
        }
        if (connection === 'open') {
            console.log('✅ Bot online!');
        }
    });

    sock.ev.on('creds.update', saveCreds);

    // Contoh command
    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;

        const body = msg.message.conversation || msg.message.extendedTextMessage?.text;
        if (body === '.ping') {
            await sock.sendMessage(msg.key.remoteJid, { text: 'Pong!' });
        }
    });
}

startBot();