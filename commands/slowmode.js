const { hasModPermission } = require('../utils/permissions');
const { sendModLog } = require('../utils/modlog');

module.exports = {
  name: 'slowmode',
  description: 'Установить режим медленного отправки сообщений в канале',
  usage: '$slowmode <секунды>  (0 — отключить)',
  permission: 'Модератор',

  async execute(message, args) {
    if (!hasModPermission(message.member)) {
      return message.reply('❌ У тебя недостаточно прав для этой команды.');
    }

    const seconds = parseInt(args[0], 10);
    if (isNaN(seconds) || seconds < 0 || seconds > 21600) {
      return message.reply('❌ Укажи число секунд от 0 до 21600 (6 часов): `$slowmode <секунды>`');
    }

    try {
      await message.channel.setRateLimitPerUser(seconds, `Slowmode установлен модератором ${message.author.tag}`);

      if (seconds === 0) {
        await message.reply('✅ Slowmode отключён в этом канале.');
      } else {
        await message.reply(`✅ Slowmode установлен: **${seconds} сек.** между сообщениями.`);
      }

      await sendModLog(message.guild, 'slowmode', message.author, message.channel.name, `Slowmode: ${seconds}s`, {
        '⏱ Задержка': `${seconds} сек.`,
        '📌 Канал': `#${message.channel.name}`,
      });
    } catch (err) {
      console.error('[slowmode]', err);
      await message.reply('❌ Что-то пошло не так при установке slowmode.');
    }
  },
};
