const { hasModPermission } = require('../utils/permissions');
const { sendModLog } = require('../utils/modlog');

module.exports = {
  name: 'unmute',
  description: 'Снять мут во всех текстовых и голосовых каналах',
  usage: '$unmute @user',
  permission: 'Модератор',

  async execute(message, args) {
    if (!hasModPermission(message.member)) {
      return message.reply('❌ У тебя недостаточно прав для этой команды.');
    }

    const target = message.mentions.members.first();
    if (!target) return message.reply('❌ Укажи пользователя: `$unmute @user`');

    try {
      // ─── 1. Remove Discord native timeout ────────────────────────────────────
      if (target.isCommunicationDisabled()) {
        await target.timeout(null, `Снятие мута модератором ${message.author.tag}`);
      }

      // ─── 2. Remove permission overwrites from ALL channels (text + voice) ────
      const allChannels = message.guild.channels.cache;
      let removedCount = 0;

      await Promise.all(
        allChannels.map(async ch => {
          const overwrite = ch.permissionOverwrites.cache.get(target.id);
          if (overwrite) {
            await ch.permissionOverwrites.delete(target.id).catch(() => {});
            removedCount++;
          }
        })
      );

      // ─── 3. Remove server-mute from voice if user is in VC ───────────────────
      if (target.voice?.channel) {
        await target.voice.setMute(false, `Unmute by ${message.author.tag}`).catch(() => {});
        await target.voice.setDeaf(false, `Unmute by ${message.author.tag}`).catch(() => {});
      }

      // ─── 4. DM to user ───────────────────────────────────────────────────────
      await target.send(
        [
          `🔊 **Мут снят** на сервере \`${message.guild.name}\``,
          ``,
          `**Модератор:** ${message.author.tag}`,
          `Ты снова можешь писать и говорить в каналах.`,
        ].join('\n')
      ).catch(() => {});

      await message.channel.send(
        `🔊 Мут снят с **${target.user.tag}**.\n` +
        `Убрано overwrites: **${removedCount}** каналов.\n` +
        `📨 Пользователю отправлено ЛС.`
      );

      await sendModLog(message.guild, 'unmute', message.author, target.user, 'Снятие мута', {
        '📌 Overwrites убрано': String(removedCount),
        '📨 ЛС': 'Отправлено',
      });
    } catch (err) {
      console.error('[unmute]', err);
      await message.channel.send('❌ Что-то пошло не так при выполнении unmute.');
    }
  },
};
