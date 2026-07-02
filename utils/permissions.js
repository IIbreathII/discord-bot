/**
 * Check if a GuildMember has moderator or admin permissions.
 * Priority: Administrator > MOD_ROLE_ID > ManageGuild
 */
function hasModPermission(member) {
  if (!member) return false;

  // Server owner always has permission
  if (member.guild.ownerId === member.id) return true;

  // Administrator permission
  if (member.permissions.has('Administrator')) return true;

  // Specific moderator role from .env
  const modRoleId = process.env.MOD_ROLE_ID;
  if (modRoleId && member.roles.cache.has(modRoleId)) return true;

  // Fallback: ManageGuild or KickMembers
  if (member.permissions.has('KickMembers') || member.permissions.has('ManageGuild')) return true;

  return false;
}

/**
 * Check if a GuildMember has admin-level permissions (for sensitive commands like ban/unban).
 */
function hasAdminPermission(member) {
  if (!member) return false;
  if (member.guild.ownerId === member.id) return true;
  if (member.permissions.has('Administrator')) return true;
  if (member.permissions.has('BanMembers')) return true;
  return false;
}

module.exports = { hasModPermission, hasAdminPermission };
