const { PREFIX } = require('../config/config');

module.exports = {
  name: 'messageCreate',
  once: false,

  async execute(message, client) {
    // Ignore bots and DMs
    if (message.author.bot || !message.guild) return;

    // Check prefix
    if (!message.content.startsWith(PREFIX)) return;

    // Parse command and args
    const args = message.content.slice(PREFIX.length).trim().split(/\s+/);
    const commandName = args.shift().toLowerCase();

    const command = client.commands.get(commandName);
    if (!command) return;

    try {
      await command.execute(message, args, client);
    } catch (err) {
      console.error(`[Command:${commandName}] Error:`, err);
      try {
        await message.reply('❌ Что-то пошло не так при выполнении команды.');
      } catch {
        // message might have been deleted
      }
    } finally {
      // Auto-delete the command message to keep channels clean
      // Skip purge (deletes itself), help (readability), chat (keep conversation visible)
      if (!['purge', 'help', 'chat'].includes(commandName)) {
        message.delete().catch(() => {});
      }
    }
  },
};
