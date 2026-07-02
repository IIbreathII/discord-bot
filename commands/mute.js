const ms = require('ms');
const { hasModPermission } = require('../utils/permissions');
const { sendModLog } = require('../utils/modlog');

module.exports = {
  name: 'mute',
  description: 'Замутить участника во всех текстовых и голосовых каналах + ЛС с причиной',
  usage: '$mute @user <10m|1h|1d> [причина]',
  permission: 'Модератор',

  async execute(message, args) {
    if (!hasModPermission(message.member)) {
      return message.reply('❌ У тебя недостаточно прав для этой команды.');
    }

    const target = message.mentions.members.first();
    if (!target) return message.reply('❌ Укажи пользователя: `$mute @user <10m|1h|1d> [причина]`');

    const durationStr = args[1];
    if (!durationStr) return message.reply('❌ Укажи длительность: `10m`, `1h`, `1d`');

    const duration = ms(durationStr);
    if (!duration || duration <= 0) {
      return message.reply('❌ Некорректная длительность. Примеры: `10m`, `1h`, `7d`');
    }
    if (duration > ms('28d')) {
      return message.reply('❌ Максимальная длительность — 28 дней.');
    }
    if (!target.moderatable) {
      return message.reply('❌ Не могу применить мут к этому пользователю (роль выше моей).');
    }

    const reason = args.slice(2).join(' ') || 'Причина не указана';

    try {
      // ─── 1. Discord native timeout (server-wide) ─────────────────────────────
      await target.timeout(duration, reason);

      // ─── 2. Text channels: deny SendMessages / reactions ─────────────────────
      const textChannels = message.guild.channels.cache.filter(
        c => c.isTextBased() && c.permissionsFor(message.guild.members.me)?.has('ManageChannels')
      );

      await Promise.all(
        textChannels.map(ch =>
          ch.permissionOverwrites.edit(target.id, {
            SendMessages: false,
            AddReactions: false,
            CreatePublicThreads: false,
            CreatePrivateThreads: false,
            SendMessagesInThreads: false,
          }).catch(() => {})
        )
      );

      // ─── 3. Voice channels: deny Speak + Connect ─────────────────────────────
      const voiceChannels = message.guild.channels.cache.filter(
        c => c.isVoiceBased() && c.permissionsFor(message.guild.members.me)?.has('ManageChannels')
      );

      await Promise.all(
        voiceChannels.map(ch =>
          ch.permissionOverwrites.edit(target.id, {
            Speak: false,
            Stream: false,
            Connect: false,
          }).catch(() => {})
        )
      );

      // ─── 4. If user is currently in a voice channel — server-mute immediately ─
      if (target.voice?.channel) {
        await target.voice.setMute(true, reason).catch(() => {});
        await target.voice.setDeaf(true, reason).catch(() => {});
      }

      // ─── 5. DM to the user with reason ───────────────────────────────────────
      await target.send(
        [
          `🔇 **Ты был замучен на сервере \`${message.guild.name}\`**`,
          ``,
          `**Причина:** ${reason}`,
          `**Длительность:** ${durationStr}`,
          `**Модератор:** ${message.author.tag}`,
          ``,
          `Если считаешь это ошибкой — обратись к администрации.`,
        ].join('\n')
      ).catch(() => {}); // user might have DMs disabled

      // ─── 6. Confirm in channel ───────────────────────────────────────────────
      await message.channel.send(
        `🔇 **${target.user.tag}** замучен во **всех каналах** на **${durationStr}**.\n` +
        `Причина: ${reason}\n` +
        `📨 Пользователю отправлено ЛС с причиной.`
      );

      await sendModLog(message.guild, 'mute', message.author, target.user, reason, {
        '⏱ Длительность': durationStr,
        '💬 Текст. каналов': String(textChannels.size),
        '🔊 Голос. каналов': String(voiceChannels.size),
        '📨 ЛС': 'Отправлено',
      });

      // ─── 7. Auto-unmute after duration ───────────────────────────────────────
      setTimeout(async () => {
        try {
          const stillMember = await message.guild.members.fetch(target.id).catch(() => null);
          if (!stillMember) return;

          // Remove all channel overwrites
          const allChannels = message.guild.channels.cache;
          await Promise.all(
            allChannels.map(ch =>
              ch.permissionOverwrites.delete(target.id).catch(() => {})
            )
          );

          // Remove voice server-mute if still in VC
          if (stillMember.voice?.channel) {
            await stillMember.voice.setMute(false).catch(() => {});
            await stillMember.voice.setDeaf(false).catch(() => {});
          }

          // DM: mute expired
          await stillMember.send(
            `🔊 **Мут снят** на сервере \`${message.guild.name}\`.\nДлительность мута **${durationStr}** истекла.`
          ).catch(() => {});

          console.log(`[Mute] Auto-unmuted ${target.user.tag} after ${durationStr}`);
        } catch (err) {
          console.error('[Mute] Auto-unmute error:', err.message);
        }
      }, duration);

    } catch (err) {
      console.error('[mute]', err);
      await message.channel.send('❌ Что-то пошло не так при выполнении mute.');
    }
  },
};
