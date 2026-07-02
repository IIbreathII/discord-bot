const { EmbedBuilder } = require('discord.js');
const { LOG_CHANNEL_NAME } = require('../config/config');

/** Colour map for different mod actions */
const ACTION_COLORS = {
  kick:       0xFFA500,
  ban:        0xFF0000,
  unban:      0x00FF7F,
  mute:       0xFFD700,
  unmute:     0x00BFFF,
  warn:       0xFF6347,
  clearwarns: 0x7CFC00,
  purge:      0x9370DB,
  slowmode:   0x4169E1,
  lock:       0xDC143C,
  unlock:     0x32CD32,
  role:       0x8A2BE2,
};

/**
 * Send a moderation log embed to the log channel.
 * @param {import('discord.js').Guild} guild
 * @param {string} action  - e.g. 'kick', 'ban', 'warn'
 * @param {import('discord.js').User} mod  - moderator who triggered action
 * @param {import('discord.js').User|string} target - affected user or description
 * @param {string} [reason]
 * @param {Object} [extra]  - extra key/value pairs to add as fields
 */
async function sendModLog(guild, action, mod, target, reason = 'Причина не указана', extra = {}) {
  try {
    const logChannel = guild.channels.cache.find(
      c => c.name === LOG_CHANNEL_NAME && c.isTextBased()
    );
    if (!logChannel) return;

    const embed = new EmbedBuilder()
      .setColor(ACTION_COLORS[action] ?? 0x95A5A6)
      .setTitle(`🔨 ${action.toUpperCase()}`)
      .addFields(
        {
          name: '👮 Модератор',
          value: `${mod.tag ?? mod} (${mod.id ?? 'N/A'})`,
          inline: true,
        },
        {
          name: '🎯 Цель',
          value: typeof target === 'string'
            ? target
            : `${target.tag ?? target} (${target.id ?? 'N/A'})`,
          inline: true,
        },
        { name: '📝 Причина', value: reason, inline: false },
      )
      .setTimestamp();

    for (const [key, value] of Object.entries(extra)) {
      embed.addFields({ name: key, value: String(value), inline: true });
    }

    await logChannel.send({ embeds: [embed] });
  } catch (err) {
    console.error('[ModLog] Failed to send log:', err.message);
  }
}

module.exports = { sendModLog };
