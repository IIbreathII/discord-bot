const { EmbedBuilder, AttachmentBuilder } = require('discord.js');
const { WELCOME_CHANNEL_NAME } = require('../config/config');

// Welcome banner colours cycling per member count milestone
const BANNER_COLORS = [0x5865F2, 0xEB459E, 0xFEE75C, 0x57F287, 0xED4245];

module.exports = {
  name: 'guildMemberAdd',
  once: false,

  async execute(member) {
    const guild = member.guild;

    // Find welcome channel by name, fallback to system channel
    const welcomeChannel =
      guild.channels.cache.find(
        c => c.name === WELCOME_CHANNEL_NAME && c.isTextBased()
      ) ?? guild.systemChannel;

    if (!welcomeChannel) return;

    try {
      const user = member.user;
      const memberCount = guild.memberCount;

      // Pick accent colour based on member count milestone
      const color = BANNER_COLORS[Math.floor(Math.random() * BANNER_COLORS.length)];

      // Account age in days
      const accountAgeMs = Date.now() - user.createdAt.getTime();
      const accountAgeDays = Math.floor(accountAgeMs / 86_400_000);
      const accountAgeStr =
        accountAgeDays < 1
          ? 'только что создан'
          : accountAgeDays === 1
          ? '1 день'
          : `${accountAgeDays} дней`;

      // Warn if account is suspiciously new (< 7 days)
      const isNewAccount = accountAgeDays < 7;

      const embed = new EmbedBuilder()
        .setColor(color)
        .setTitle(`👋 Добро пожаловать, ${user.username}!`)
        .setDescription(
          [
            `Привет, ${member}! Рады видеть тебя на **${guild.name}**! 🎉`,
            '',
            '📌 Ознакомься с правилами сервера и хорошо проведи время!',
            isNewAccount
              ? '\n> ⚠️ **Аккаунт создан совсем недавно** — будь внимателен, новые аккаунты часто используются для спама.'
              : '',
          ].join('\n')
        )
        .setThumbnail(user.displayAvatarURL({ size: 256, dynamic: true }))
        .addFields(
          {
            name: '🆔 ID пользователя',
            value: user.id,
            inline: true,
          },
          {
            name: '📅 Аккаунт создан',
            value: `<t:${Math.floor(user.createdAt.getTime() / 1000)}:R>`,
            inline: true,
          },
          {
            name: '📊 Возраст аккаунта',
            value: accountAgeStr,
            inline: true,
          },
          {
            name: '👥 Участник #',
            value: `**${memberCount}**-й на сервере`,
            inline: true,
          },
        )
        .setImage(guild.bannerURL({ size: 1024 }) ?? null)
        .setFooter({
          text: guild.name,
          iconURL: guild.iconURL() ?? undefined,
        })
        .setTimestamp();

      // Remove null image if guild has no banner
      if (!guild.bannerURL()) embed.setImage(null);

      await welcomeChannel.send({
        content: `${member} → **#${welcomeChannel.name}**`,
        embeds: [embed],
      });
    } catch (err) {
      console.error('[guildMemberAdd] Greetings error:', err.message);
    }
  },
};
