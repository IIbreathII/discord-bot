const { hasModPermission } = require('../utils/permissions');
const { sendModLog } = require('../utils/modlog');

module.exports = {
  name: 'purge',
  description: 'Массовое удаление сообщений в текущем канале',
  usage: '$purge <количество>',
  permission: 'Модератор',

  async execute(message, args) {
    if (!hasModPermission(message.member)) {
      return message.reply('❌ У тебя недостаточно прав для этой команды.');
    }

    const amount = parseInt(args[0], 10);
    if (!amount || amount < 1 || amount > 100) {
      return message.reply('❌ Укажи число от 1 до 100: `$purge <количество>`');
    }

    try {
      // Delete the command message first, then bulk delete
      await message.delete().catch(() => {});
      const deleted = await message.channel.bulkDelete(amount, true);

      const confirm = await message.channel.send(
        `🗑️ Удалено **${deleted.size}** сообщений.`
      );

      // Auto-delete confirmation after 3 seconds
      setTimeout(() => confirm.delete().catch(() => {}), 3000);

      await sendModLog(message.guild, 'purge', message.author, message.channel.name, 'Массовое удаление', {
        '🗑️ Удалено': String(deleted.size),
        '📌 Канал': `#${message.channel.name}`,
      });
    } catch (err) {
      console.error('[purge]', err);
      await message.channel.send('❌ Что-то пошло не так при удалении сообщений. Возможно, сообщениям больше 14 дней.');
    }
  },
};
