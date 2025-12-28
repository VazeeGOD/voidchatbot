const TelegramBot = require('node-telegram-bot-api');

// Ambil token dari environment variable Railway
const TOKEN = process.env.TOKEN;

if (!TOKEN) {
  console.error("Error: TOKEN bot belum diset di environment variable!");
  process.exit(1);
}

// Bot dengan polling aman anti 409
const bot = new TelegramBot(TOKEN, {
  polling: { interval: 1000, autoStart: true, restart: true }
});

// Queue & pasangan
let queue = [];
let pairs = {};

// Tombol Inline
const mainKeyboard = {
  reply_markup: {
    inline_keyboard: [
      [{ text: '🔍 Cari Partner', callback_data: 'search' }],
      [{ text: '❌ Stop', callback_data: 'stop' }],
      [{ text: '⏭️ Next', callback_data: 'next' }]
    ]
  }
};

// Start
bot.onText(/\/start/, (msg) => {
  bot.sendMessage(msg.chat.id, "👻 Selamat datang di Anonymous Chat!\nGunakan tombol di bawah untuk mulai.", mainKeyboard);
});

// Tombol Inline Handler
bot.on('callback_query', (query) => {
  const userId = query.message.chat.id;
  const data = query.data;

  if (data === 'search' || data === 'next') {
    if (pairs[userId]) {
      const partnerId = pairs[userId];
      delete pairs[userId];
      delete pairs[partnerId];
      bot.sendMessage(partnerId, '❌ Partner keluar.');
      if (data === 'next') bot.sendMessage(userId, '⏭️ Mencari partner baru...');
    }

    if (queue.includes(userId)) return bot.answerCallbackQuery(query.id, { text: '⏳ Menunggu partner...' });

    if (queue.length > 0) {
      const partnerId = queue.shift();
      pairs[userId] = partnerId;
      pairs[partnerId] = userId;
      bot.sendMessage(userId, '✅ Partner ditemukan! Mulai chat.', mainKeyboard);
      bot.sendMessage(partnerId, '✅ Partner ditemukan! Mulai chat.', mainKeyboard);
    } else {
      queue.push(userId);
      bot.sendMessage(userId, '⏳ Mencari partner...', mainKeyboard);
    }
    return bot.answerCallbackQuery(query.id);
  }

  if (data === 'stop') {
    if (pairs[userId]) {
      const partnerId = pairs[userId];
      delete pairs[userId];
      delete pairs[partnerId];
      bot.sendMessage(partnerId, '❌ Partner keluar.', mainKeyboard);
      bot.sendMessage(userId, '❌ Chat dihentikan.', mainKeyboard);
    } else {
      queue = queue.filter(id => id !== userId);
      bot.sendMessage(userId, '❌ Kamu tidak sedang chat.', mainKeyboard);
    }
    return bot.answerCallbackQuery(query.id);
  }
});

// Forward Chat + Typing Indicator
bot.on('message', (msg) => {
  const userId = msg.chat.id;
  if (msg.text && msg.text.startsWith('/')) return;

  const partnerId = pairs[userId];
  if (!partnerId) return;

  // Typing indicator sebelum forward pesan
  bot.sendChatAction(partnerId, 'typing');

  if (msg.text) bot.sendMessage(partnerId, msg.text);
  if (msg.photo) bot.sendPhoto(partnerId, msg.photo[msg.photo.length - 1].file_id);
  if (msg.voice) bot.sendVoice(partnerId, msg.voice.file_id);
  if (msg.sticker) bot.sendSticker(partnerId, msg.sticker.file_id);
  if (msg.video) bot.sendVideo(partnerId, msg.video.file_id);
  if (msg.video_note) bot.sendVideoNote(partnerId, msg.video_note.file_id);
  if (msg.animation) bot.sendAnimation(partnerId, msg.animation.file_id);
});

// Polling error handler
bot.on('polling_error', (error) => {
  console.log('Polling error:', error.code, error.message);
});
