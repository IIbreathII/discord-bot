const { EmbedBuilder } = require('discord.js');
const { hasModPermission } = require('../utils/permissions');

module.exports = {
  name: 'userinfo',
  description: 'Показать информацию о пользователе',
  usage: '$userinfo [@user]',
  permission: 'Модератор',

  async execute(message, args) {
    if (!hasModPermission(message.member)) {
      return message.reply('❌ У тебя недостаточно прав для этой команды.');
    }

    const target = message.mentions.members.first() ?? message.member;

    try {
      const user = target.user;
      const joinedAt = target.joinedAt
        ? `<t:${Math.floor(target.joinedAt.getTime() / 1000)}:F>`
        : 'Неизвестно';
      const createdAt = `<t:${Math.floor(user.createdAt.getTime() / 1000)}:F>`;

      const roles = target.roles.cache
        .filter(r => r.id !== message.guild.roles.everyone.id)
        .sort((a, b) => b.position - a.position)
        .map(r => r.toString())
        .slice(0, 10)
        .join(', ') || 'Нет ролей';

      const embed = new EmbedBuilder()
        .setTitle(`👤 ${user.tag}`)
        .setThumbnail(user.displayAvatarURL({ size: 256 }))
        .setColor(target.displayHexColor ?? 0x5865F2)
        .addFields(
          { name: '🆔 ID', value: user.id, inline: true },
          { name: '📛 Никнейм', value: target.nickname ?? 'Нет', inline: true },
          { name: '🤖 Бот?', value: user.bot ? 'Да' : 'Нет', inline: true },
          { name: '📅 Аккаунт создан', value: createdAt, inline: false },
          { name: '📥 Зашёл на сервер', value: joinedAt, inline: false },
          { name: `🎭 Роли (${target.roles.cache.size - 1})`, value: roles, inline: false },
        )
        .setTimestamp()
        .setFooter({ text: `Запрошено: ${message.author.tag}` });

      await message.reply({ embeds: [embed] });
    } catch (err) {
      console.error('[userinfo]', err);
      await message.reply('❌ Что-то пошло не так при получении информации о пользователе.');
    }
  },
};
