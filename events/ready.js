const { PermissionsBitField } = require('discord.js');
const { MOD_CHANNEL_NAME } = require('../config/config');

module.exports = {
  name: 'clientReady',   // fixed: was 'ready' (deprecated in discord.js v14)
  once: true,

  async execute(client) {
    console.log(`[Ready] Logged in as ${client.user.tag}`);

    const guild = client.guilds.cache.get(process.env.GUILD_ID);
    if (!guild) {
      console.warn('[Ready] GUILD_ID not found or bot is not in that guild.');
      return;
    }

    // ── Ensure mod channel exists ──────────────────────────────────────────────
    const existing = guild.channels.cache.find(c => c.name === MOD_CHANNEL_NAME);
    if (!existing) {
      try {
        const modRoleId = process.env.MOD_ROLE_ID;

        const permissionOverwrites = [
          // Deny @everyone — channel hidden from regular members
          {
            id: guild.roles.everyone.id,
            deny: [PermissionsBitField.Flags.ViewChannel],
          },
          // Allow the bot itself to always see and write in the channel
          {
            id: client.user.id,
            allow: [
              PermissionsBitField.Flags.ViewChannel,
              PermissionsBitField.Flags.SendMessages,
              PermissionsBitField.Flags.ReadMessageHistory,
              PermissionsBitField.Flags.EmbedLinks,
            ],
          },
        ];

        if (modRoleId) {
          // Explicitly allow the moderator role
          permissionOverwrites.push({
            id: modRoleId,
            allow: [
              PermissionsBitField.Flags.ViewChannel,
              PermissionsBitField.Flags.SendMessages,
              PermissionsBitField.Flags.ReadMessageHistory,
              PermissionsBitField.Flags.EmbedLinks,
            ],
          });
          console.log(`[Ready] Granting access to MOD_ROLE_ID: ${modRoleId}`);
        } else {
          console.warn('[Ready] MOD_ROLE_ID is not set — channel will be visible only to the bot.');
        }

        const modChannel = await guild.channels.create({
          name: MOD_CHANNEL_NAME,
          topic: 'Канал для команд модераторов. Используй $help для списка команд.',
          permissionOverwrites,
        });

        console.log(`[Ready] Created mod channel: #${modChannel.name} (id: ${modChannel.id})`);
        await modChannel.send(
          '✅ **Бот запущен!** Используй `$help` для просмотра всех доступных команд.'
        );
      } catch (err) {
        console.error('[Ready] Failed to create mod channel:', err.message);
      }
    } else {
      console.log(`[Ready] Mod channel already exists: #${existing.name} (id: ${existing.id})`);

      // ── Patch permissions on the existing channel if MOD_ROLE_ID is set ──────
      const modRoleId = process.env.MOD_ROLE_ID;
      if (modRoleId) {
        try {
          await existing.permissionOverwrites.edit(guild.roles.everyone.id, {
            ViewChannel: false,
          });
          await existing.permissionOverwrites.edit(modRoleId, {
            ViewChannel: true,
            SendMessages: true,
            ReadMessageHistory: true,
            EmbedLinks: true,
          });
          await existing.permissionOverwrites.edit(client.user.id, {
            ViewChannel: true,
            SendMessages: true,
            ReadMessageHistory: true,
            EmbedLinks: true,
          });
          console.log(`[Ready] Permissions patched on #${existing.name}`);
        } catch (err) {
          console.error('[Ready] Failed to patch permissions:', err.message);
        }
      }
    }
  },
};
