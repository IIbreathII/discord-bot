const { EmbedBuilder } = require('discord.js');
const { MOD_CHANNEL_NAME } = require('../config/config');

/** All commands to display in help — maintained manually */
const COMMANDS = [
  // ── Moderation ──────────────────────────────────────────────────────────────
  {
    category: '👮 Базовая модерация',
    commands: [
      { usage: '$kick @user [причина]',          description: 'Выгнать участника с сервера' },
      { usage: '$ban @user [причина]',            description: 'Перманентно забанить участника' },
      { usage: '$unban <userId>',                 description: 'Разбанить пользователя по ID' },
      { usage: '$mute @user <10m|1h|1d> [причина]', description: 'Выдать timeout участнику' },
      { usage: '$unmute @user',                   description: 'Снять timeout' },
      { usage: '$warn @user [причина]',           description: 'Выдать предупреждение (с автоэскалацией)' },
      { usage: '$warnings @user',                 description: 'Посмотреть предупреждения' },
      { usage: '$clearwarns @user',               description: 'Сбросить все предупреждения' },
    ],
  },
  // ── Channels ─────────────────────────────────────────────────────────────────
  {
    category: '📌 Каналы',
    commands: [
      { usage: '$purge <число>',       description: 'Удалить до 100 последних сообщений' },
      { usage: '$slowmode <секунды>',  description: 'Slowmode в канале (0 — отключить)' },
      { usage: '$lock',                description: 'Заблокировать канал (@everyone)' },
      { usage: '$unlock',              description: 'Разблокировать канал' },
    ],
  },
  // ── Roles & Info ─────────────────────────────────────────────────────────────
  {
    category: '🎭 Роли и информация',
    commands: [
      { usage: '$role add/remove @user <роль>', description: 'Управление ролями участника' },
      { usage: '$userinfo [@user]',             description: 'Информация о пользователе' },
    ],
  },
  // ── Auto-escalation ───────────────────────────────────────────────────────────
  {
    category: '⚡ Автоэскалация варнов',
    commands: [
      { usage: '3 варна → mute 1h', description: 'Автоматический timeout на 1 час' },
      { usage: '5 варнов → kick',   description: 'Автоматический кик' },
      { usage: '7 варнов → ban',    description: 'Автоматический перманентный бан' },
    ],
  },
  // ── AI Chat ──────────────────────────────────────────────────────────────────
  {
    category: '🤖 AI ассистент',
    commands: [
      { usage: '$chat <сообщение>', description: 'Поболтать с AI (Groq / LLaMA-3.3). Контекст 10 сообщений на канал' },
    ],
  },
];

module.exports = {
  name: 'help',
  description: 'Показать список всех команд (только в мод-канале)',
  usage: '$help',
  permission: 'Модератор',

  async execute(message) {
    // Only works in the mod channel
    if (message.channel.name !== MOD_CHANNEL_NAME) {
      return message.reply(`❌ Команда \`$help\` работает только в канале **#${MOD_CHANNEL_NAME}**.`);
    }

    const embed = new EmbedBuilder()
      .setTitle('📋 Discord Mod Bot — Список команд')
      .setDescription(`Префикс команд: \`$\`\nВсе команды доступны только для модераторов.`)
      .setColor(0x5865F2)
      .setTimestamp()
      .setFooter({ text: 'Discord Mod Bot • Используй $help в #mod-commands' });

    for (const section of COMMANDS) {
      const value = section.commands
        .map(c => `\`${c.usage}\` — ${c.description}`)
        .join('\n');
      embed.addFields({ name: section.category, value, inline: false });
    }

    await message.reply({ embeds: [embed] });
  },
};
