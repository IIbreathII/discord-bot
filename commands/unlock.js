const { hasModPermission } = require('../utils/permissions');
const { sendModLog } = require('../utils/modlog');

module.exports = {
  name: 'unlock',
  description: 'Разблокировать текущий канал (разрешить отправку сообщений @everyone)',
  usage: '$unlock',
  permission: 'Модератор',

  async execute(message) {
    if (!hasModPermission(message.member)) {
      return message.reply('❌ У тебя недостаточно прав для этой команды.');
    }

    try {
      await message.channel.permissionOverwrites.edit(message.guild.roles.everyone, {
        SendMessages: null, // null = inherit from category/default
      });

      await message.reply('🔓 Канал разблокирован. Участники снова могут отправлять сообщения.');
      await sendModLog(message.guild, 'unlock', message.author, message.channel.name, 'Разблокировка канала', {
        '📌 Канал': `#${message.channel.name}`,
      });
    } catch (err) {
      console.error('[unlock]', err);
      await message.reply('❌ Что-то пошло не так при разблокировке канала.');
    }
  },
};
