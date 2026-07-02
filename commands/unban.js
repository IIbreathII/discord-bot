const { hasAdminPermission } = require('../utils/permissions');
const { sendModLog } = require('../utils/modlog');

module.exports = {
  name: 'unban',
  description: 'Разбанить пользователя по ID',
  usage: '$unban <userId>',
  permission: 'Администратор',

  async execute(message, args) {
    if (!hasAdminPermission(message.member)) {
      return message.reply('❌ У тебя недостаточно прав для этой команды.');
    }

    const userId = args[0];
    if (!userId || !/^\d{17,19}$/.test(userId)) {
      return message.reply('❌ Укажи корректный ID пользователя: `$unban <userId>`');
    }

    try {
      const banEntry = await message.guild.bans.fetch(userId).catch(() => null);
      if (!banEntry) {
        return message.reply('❌ Этот пользователь не забанен на этом сервере.');
      }

      await message.guild.members.unban(userId, `Разбан модератором ${message.author.tag}`);
      await message.reply(`✅ Пользователь \`${banEntry.user.tag}\` (${userId}) разбанен.`);
      await sendModLog(message.guild, 'unban', message.author, banEntry.user, 'Разбан');
    } catch (err) {
      console.error('[unban]', err);
      await message.reply('❌ Что-то пошло не так при выполнении unban.');
    }
  },
};
