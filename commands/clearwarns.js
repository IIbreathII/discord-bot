const { hasModPermission } = require('../utils/permissions');
const { sendModLog } = require('../utils/modlog');
const { clearWarns, getWarns } = require('../utils/storage');

module.exports = {
  name: 'clearwarns',
  description: 'Сбросить все предупреждения пользователя',
  usage: '$clearwarns @user',
  permission: 'Модератор',

  async execute(message, args) {
    if (!hasModPermission(message.member)) {
      return message.reply('❌ У тебя недостаточно прав для этой команды.');
    }

    const target = message.mentions.users.first();
    if (!target) return message.reply('❌ Укажи пользователя: `$clearwarns @user`');

    try {
      const before = getWarns(target.id).length;
      if (before === 0) {
        return message.reply(`ℹ️ У ${target.tag} нет предупреждений для сброса.`);
      }

      clearWarns(target.id);
      await message.reply(`✅ Все **${before}** предупреждений ${target.tag} сброшены.`);
      await sendModLog(message.guild, 'clearwarns', message.author, target, `Сброс ${before} варнов`);
    } catch (err) {
      console.error('[clearwarns]', err);
      await message.reply('❌ Что-то пошло не так при сбросе варнов.');
    }
  },
};
