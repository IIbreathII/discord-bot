// ─── Bot Config ───────────────────────────────────────────────────────────────
module.exports = {
  /** Command prefix */
  PREFIX: '$',

  /** Name of the private moderator channel */
  MOD_CHANNEL_NAME: process.env.MOD_CHANNEL_NAME || 'mod-commands',

  /** Name of the mod-log channel */
  LOG_CHANNEL_NAME: process.env.LOG_CHANNEL_NAME || 'mod-logs',

  /** Name of the greetings channel for new members */
  WELCOME_CHANNEL_NAME: process.env.WELCOME_CHANNEL_NAME || 'general',

  /**
   * Auto-escalation thresholds for warns.
   * When a user hits a threshold, the specified action is applied.
   * Actions: 'mute' | 'kick' | 'ban'
   * duration: ms string, only used for 'mute'
   */
  WARN_THRESHOLDS: [
    { count: 3, action: 'mute', duration: '1h', reason: 'Автоэскалация: 3 предупреждения' },
    { count: 5, action: 'kick', reason: 'Автоэскалация: 5 предупреждений' },
    { count: 7, action: 'ban', reason: 'Автоэскалация: 7 предупреждений — перманентный бан' },
  ],
};
