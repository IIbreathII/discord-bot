const { PermissionsBitField } = require('discord.js');
const { hasModPermission } = require('../utils/permissions');
const { sendModLog } = require('../utils/modlog');

module.exports = {
  name: 'lock',
  description: 'Заблокировать текущий канал (запретить отправку сообщений @everyone)',
  usage: '$lock',
  permission: 'Модератор',

  async execute(message) {
    if (!hasModPermission(message.member)) {
      return message.reply('❌ У тебя недостаточно прав для этой команды.');
    }

    try {
      await message.channel.permissionOverwrites.edit(message.guild.roles.everyone, {
        SendMessages: false,
      });

      await message.reply('🔒 Канал заблокирован. Участники не могут отправлять сообщения.');
      await sendModLog(message.guild, 'lock', message.author, message.channel.name, 'Блокировка канала', {
        '📌 Канал': `#${message.channel.name}`,
      });
    } catch (err) {
      console.error('[lock]', err);
      await message.reply('❌ Что-то пошло не так при блокировке канала.');
    }
  },
};
