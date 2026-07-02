const { hasAdminPermission } = require('../utils/permissions');
const { sendModLog } = require('../utils/modlog');

module.exports = {
  name: 'ban',
  description: 'Перманентно забанить участника',
  usage: '$ban @user [причина]',
  permission: 'Администратор',

  async execute(message, args) {
    if (!hasAdminPermission(message.member)) {
      return message.reply('❌ У тебя недостаточно прав для этой команды.');
    }

    const target = message.mentions.members.first();
    if (!target) return message.reply('❌ Укажи пользователя: `$ban @user [причина]`');

    if (!target.bannable) {
      return message.reply('❌ Не могу забанить этого пользователя (роль выше моей или владелец сервера).');
    }

    const reason = args.slice(1).join(' ') || 'Причина не указана';

    try {
      await target.send(`🔨 Ты был забанен на сервере **${message.guild.name}**.\nПричина: ${reason}`).catch(() => {});
      await target.ban({ reason, deleteMessageSeconds: 0 });
      await message.reply(`✅ ${target.user.tag} был забанен. Причина: ${reason}`);
      await sendModLog(message.guild, 'ban', message.author, target.user, reason);
    } catch (err) {
      console.error('[ban]', err);
      await message.reply('❌ Что-то пошло не так при выполнении ban.');
    }
  },
};
