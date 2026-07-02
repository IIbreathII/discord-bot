const ms = require('ms');
const { hasModPermission } = require('../utils/permissions');
const { sendModLog } = require('../utils/modlog');
const { addWarn } = require('../utils/storage');
const { WARN_THRESHOLDS } = require('../config/config');

module.exports = {
  name: 'warn',
  description: 'Выдать предупреждение участнику (с автоэскалацией)',
  usage: '$warn @user [причина]',
  permission: 'Модератор',

  async execute(message, args) {
    if (!hasModPermission(message.member)) {
      return message.reply('❌ У тебя недостаточно прав для этой команды.');
    }

    const target = message.mentions.members.first();
    if (!target) return message.reply('❌ Укажи пользователя: `$warn @user [причина]`');

    if (target.id === message.author.id) {
      return message.reply('❌ Нельзя выдать варн самому себе.');
    }

    const reason = args.slice(1).join(' ') || 'Причина не указана';

    try {
      const totalWarns = addWarn(target.id, reason, message.author.tag);

      await target.send(
        `⚠️ Ты получил предупреждение на сервере **${message.guild.name}**.\n` +
        `Причина: ${reason}\n` +
        `Всего предупреждений: ${totalWarns}`
      ).catch(() => {});

      await message.reply(
        `⚠️ ${target.user.tag} получил предупреждение (всего: **${totalWarns}**).\nПричина: ${reason}`
      );

      await sendModLog(message.guild, 'warn', message.author, target.user, reason, {
        '⚠️ Варнов всего': String(totalWarns),
      });

      // ── Auto-escalation ────────────────────────────────────────────────────
      const threshold = WARN_THRESHOLDS
        .slice()
        .reverse()
        .find(t => totalWarns >= t.count);

      if (threshold) {
        const escalationReason = threshold.reason;

        if (threshold.action === 'mute' && threshold.duration) {
          const duration = ms(threshold.duration);
          if (target.moderatable) {
            await target.timeout(duration, escalationReason);
            await message.channel.send(
              `🔇 Автоэскалация: ${target.user.tag} получил timeout **${threshold.duration}** (${totalWarns} варнов).`
            );
            await sendModLog(message.guild, 'mute', message.client.user, target.user, escalationReason, {
              '⚡ Триггер': `${totalWarns} варнов`,
              '⏱ Длительность': threshold.duration,
            });
          }
        } else if (threshold.action === 'kick') {
          if (target.kickable) {
            await target.kick(escalationReason);
            await message.channel.send(
              `👢 Автоэскалация: ${target.user.tag} выгнан (${totalWarns} варнов).`
            );
            await sendModLog(message.guild, 'kick', message.client.user, target.user, escalationReason, {
              '⚡ Триггер': `${totalWarns} варнов`,
            });
          }
        } else if (threshold.action === 'ban') {
          if (target.bannable) {
            await target.ban({ reason: escalationReason });
            await message.channel.send(
              `🔨 Автоэскалация: ${target.user.tag} забанен (${totalWarns} варнов).`
            );
            await sendModLog(message.guild, 'ban', message.client.user, target.user, escalationReason, {
              '⚡ Триггер': `${totalWarns} варнов`,
            });
          }
        }
      }
    } catch (err) {
      console.error('[warn]', err);
      await message.reply('❌ Что-то пошло не так при выполнении warn.');
    }
  },
};
