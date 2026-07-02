const { hasModPermission } = require('../utils/permissions');
const { sendModLog } = require('../utils/modlog');

module.exports = {
  name: 'kick',
  description: 'Выгнать участника с сервера',
  usage: '$kick @user [причина]',
  permission: 'Модератор',

  async execute(message, args) {
    if (!hasModPermission(message.member)) {
      return message.reply('❌ У тебя недостаточно прав для этой команды.');
    }

    const target = message.mentions.members.first();
    if (!target) return message.reply('❌ Укажи пользователя: `$kick @user [причина]`');

    if (!target.kickable) {
      return message.reply('❌ Не могу выгнать этого пользователя (роль выше моей или владелец сервера).');
    }

    const reason = args.slice(1).join(' ') || 'Причина не указана';

    try {
      await target.send(`👢 Ты был выгнан с сервера **${message.guild.name}**.\nПричина: ${reason}`).catch(() => {});
      await target.kick(reason);
      await message.reply(`✅ ${target.user.tag} был выгнан. Причина: ${reason}`);
      await sendModLog(message.guild, 'kick', message.author, target.user, reason);
    } catch (err) {
      console.error('[kick]', err);
      await message.reply('❌ Что-то пошло не так при выполнении kick.');
    }
  },
};
