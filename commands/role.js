const { hasModPermission } = require('../utils/permissions');
const { sendModLog } = require('../utils/modlog');

module.exports = {
  name: 'role',
  description: 'Добавить или убрать роль у участника',
  usage: '$role add/remove @user <название роли>',
  permission: 'Модератор',

  async execute(message, args) {
    if (!hasModPermission(message.member)) {
      return message.reply('❌ У тебя недостаточно прав для этой команды.');
    }

    const subcommand = args[0]?.toLowerCase();
    if (!['add', 'remove'].includes(subcommand)) {
      return message.reply('❌ Укажи действие: `add` или `remove`. Пример: `$role add @user Модератор`');
    }

    const target = message.mentions.members.first();
    if (!target) return message.reply('❌ Укажи пользователя: `$role add/remove @user <роль>`');

    const roleName = args.slice(2).join(' ');
    if (!roleName) return message.reply('❌ Укажи название роли.');

    const role = message.guild.roles.cache.find(
      r => r.name.toLowerCase() === roleName.toLowerCase()
    );
    if (!role) return message.reply(`❌ Роль \`${roleName}\` не найдена на сервере.`);

    // Prevent assigning roles higher than the bot's highest role
    if (role.position >= message.guild.members.me.roles.highest.position) {
      return message.reply('❌ Не могу управлять этой ролью — она выше или равна моей высшей роли.');
    }

    try {
      if (subcommand === 'add') {
        if (target.roles.cache.has(role.id)) {
          return message.reply(`ℹ️ У ${target.user.tag} уже есть роль \`${role.name}\`.`);
        }
        await target.roles.add(role, `Добавлено модератором ${message.author.tag}`);
        await message.reply(`✅ Роль \`${role.name}\` добавлена ${target.user.tag}.`);
      } else {
        if (!target.roles.cache.has(role.id)) {
          return message.reply(`ℹ️ У ${target.user.tag} нет роли \`${role.name}\`.`);
        }
        await target.roles.remove(role, `Убрано модератором ${message.author.tag}`);
        await message.reply(`✅ Роль \`${role.name}\` убрана у ${target.user.tag}.`);
      }

      await sendModLog(message.guild, 'role', message.author, target.user, `${subcommand} ${role.name}`, {
        '🎭 Роль': role.name,
        '⚙️ Действие': subcommand === 'add' ? 'Добавлена' : 'Убрана',
      });
    } catch (err) {
      console.error('[role]', err);
      await message.reply('❌ Что-то пошло не так при управлении ролью.');
    }
  },
};
