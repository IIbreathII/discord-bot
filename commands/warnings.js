const { EmbedBuilder } = require('discord.js');
const { hasModPermission } = require('../utils/permissions');
const { getWarns } = require('../utils/storage');

module.exports = {
  name: 'warnings',
  description: 'Посмотреть список предупреждений пользователя',
  usage: '$warnings @user',
  permission: 'Модератор',

  async execute(message, args) {
    if (!hasModPermission(message.member)) {
      return message.reply('❌ У тебя недостаточно прав для этой команды.');
    }

    const target = message.mentions.users.first();
    if (!target) return message.reply('❌ Укажи пользователя: `$warnings @user`');

    try {
      const warns = getWarns(target.id);

      const embed = new EmbedBuilder()
        .setTitle(`⚠️ Предупреждения: ${target.tag}`)
        .setColor(warns.length === 0 ? 0x00FF7F : 0xFF6347)
        .setThumbnail(target.displayAvatarURL())
        .setFooter({ text: `ID: ${target.id}` })
        .setTimestamp();

      if (warns.length === 0) {
        embed.setDescription('✅ Предупреждений нет.');
      } else {
        embed.setDescription(`Всего предупреждений: **${warns.length}**`);
        warns.forEach((w, i) => {
          embed.addFields({
            name: `#${i + 1} — ${new Date(w.date).toLocaleDateString('ru-RU')}`,
            value: `**Причина:** ${w.reason}\n**Модератор:** ${w.mod}`,
            inline: false,
          });
        });
      }

      await message.reply({ embeds: [embed] });
    } catch (err) {
      console.error('[warnings]', err);
      await message.reply('❌ Что-то пошло не так при получении варнов.');
    }
  },
};
