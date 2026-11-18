'use strict';

const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits, MessageFlags } = require('discord.js');
const store = require('./store');
const ui = require('./ui');
const guard = require('./guard');

const COLOR = { info: 0x22d3ee, warn: 0xf59e0b, bad: 0xef4444, ok: 0x34d399 };

function isMod(member, settings) {
  if (!member) return false;
  if (member.permissions && member.permissions.has(PermissionFlagsBits.ModerateMembers)) return true;
  const modRole = settings.modRole;
  return !!modRole && member.roles.cache.has(modRole);
}

function canBotAct(guild, permission) {
  if (!guild.members.me) return false;
  return guild.members.me.permissions.has(permission);
}

function parseDuration(str) {
  if (!str) return 0;
  const m = /^(\d+)(s|m|h|d)?$/i.exec(String(str).trim());
  if (!m) return 0;
  const n = parseInt(m[1], 10);
  const mult = { s: 1000, m: 60000, h: 3600000, d: 86400000 }[(m[2] || 'm').toLowerCase()];
  return n * mult;
}

function fmtDuration(ms) {
  const s = Math.floor(ms / 1000);
  if (s < 60) return s + 's';
  if (s < 3600) return Math.floor(s / 60) + 'm';
  if (s < 86400) return Math.floor(s / 3600) + 'h';
  return Math.floor(s / 86400) + 'd';
}

const MEMBER_FETCH_TIMEOUT_MS = 1500;

function withTimeout(promise, timeoutMs, label) {
  let timer = null;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(label + ' timed out after ' + timeoutMs + 'ms')), timeoutMs);
  });
  return Promise.race([Promise.resolve(promise), timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

async function fetchMember(guild, userId) {
  try {
    return await withTimeout(guild.members.fetch(userId).catch(() => null), MEMBER_FETCH_TIMEOUT_MS, 'member fetch');
  } catch {
    return null;
  }
}

async function adminChannel(client, gid, settings) {
  if (settings.adminChannel) {
    const ch = await client.channels.fetch(settings.adminChannel).catch(() => null);
    if (ch) return ch;
  }
  const g = client.guilds.cache.get(gid);
  if (g && g.ownerId) {
    const owner = await g.members.fetch(g.ownerId).catch(() => null);
    if (owner) {
      const dm = await owner.createDM().catch(() => null);
      if (dm) return dm;
    }
  }
  return null;
}

function approvalButtons(id) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`modapp:mute:${id}`).setLabel('Mute 10m').setStyle(ButtonStyle.Primary).setEmoji('ðŸ”‡'),
    new ButtonBuilder().setCustomId(`modapp:kick:${id}`).setLabel('Kick').setStyle(ButtonStyle.Danger).setEmoji('ðŸ‘¢'),
    new ButtonBuilder().setCustomId(`modapp:dismiss:${id}`).setLabel('Dismiss').setStyle(ButtonStyle.Secondary).setEmoji('âœ–')
  );
}

async function sendForApproval(client, guild, settings, entry) {
  const pending = store.addPending(guild.id, entry);
  const ch = await adminChannel(client, guild.id, settings);
  if (!ch) return { pending, sent: false };
  const em = new EmbedBuilder()
    .setTitle(`ðŸš¨ Mod approval #${pending.id}`)
    .setColor(COLOR.warn)
    .addFields(
      { name: 'user', value: `<@${entry.userId}> (\`${entry.userId}\`)`, inline: true },
      { name: 'by', value: entry.byTag ? `<@${entry.by}>` : 'automod', inline: true },
      { name: 'reason', value: String(entry.reason || 'â€”').slice(0, 1000), inline: false }
    )
    .setFooter({ text: 'bot will only act after you confirm' })
    .setTimestamp();
  const msg = await ch.send({ embeds: [em], components: [approvalButtons(pending.id)] }).catch(() => null);
  if (msg) pending.messageId = msg.id;
  store.save();
  return { pending, sent: true };
}

async function applyPunishment(interactionOrGuild, action, entry) {
  const guild = interactionOrGuild.guild || interactionOrGuild;
  const me = guild.members.me;
  try {
    if (action === 'mute') {
      const member = await guild.members.fetch(entry.userId).catch(() => null);
      if (!member) return { ok: false, why: 'member not found' };
      if (!me.permissions.has(PermissionFlagsBits.ModerateMembers)) return { ok: false, why: 'bot lacks Moderate Members permission' };
      await member.timeout(10 * 60000, 'OMNI mod approval');
      return { ok: true, what: 'muted 10m' };
    }
    if (action === 'kick') {
      const member = await guild.members.fetch(entry.userId).catch(() => null);
      if (!member) return { ok: false, why: 'member not found' };
      if (!me.permissions.has(PermissionFlagsBits.KickMembers)) return { ok: false, why: 'bot lacks Kick permission' };
      await member.kick('OMNI mod approval');
      return { ok: true, what: 'kicked' };
    }
    if (action === 'dismiss') return { ok: true, what: 'dismissed' };
    return { ok: false, why: 'unknown action' };
  } catch (e) {
    return { ok: false, why: e.message.slice(0, 200) };
  }
}

function checkMessage(content, settings) {
  const am = settings.automod;
  if (!am || !am.enabled) return null;
  const words = am.words || [];
  const low = String(content).toLowerCase();
  for (const w of words) {
    if (!w) continue;
    const re = new RegExp(`(^|[^a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`, 'i');
    if (re.test(low)) return w;
  }
  return null;
}

function defineCommands() {
  const modOnly = {
    getDefaultMemberPermissions: () => PermissionFlagsBits.ModerateMembers.toString(),
    dm_permission: false,
  };

  const RAW = [
    {
      name: 'modsetup',
      description: 'Set the admin channel + mod role (approvals and logs go here)',
      ...modOnly,
      options: [
        { name: 'admin_channel', description: 'channel for approval requests + logs', type: 7, required: true },
        { name: 'mod_role', description: 'role that can approve', type: 8, required: false },
      ],
      run: async (interaction) => {
        const s = store.settings(interaction.guildId);
        s.adminChannel = interaction.options.getChannel('admin_channel').id;
        const role = interaction.options.getRole('mod_role');
        if (role) s.modRole = role.id;
        store.initDefaults(store.guild(interaction.guildId));
        store.save();
        const em = new EmbedBuilder().setTitle('âœ… Moderation configured').setColor(COLOR.ok)
          .addFields({ name: 'admin channel', value: `<#${s.adminChannel}>`, inline: true }, { name: 'mod role', value: role ? `<@&${role.id}>` : '(permission-based)', inline: true })
          .setDescription('Automod defaults loaded (12 words, action = **report**). The bot will never punish without admin confirmation unless you change the action.');
        await interaction.reply({ embeds: [em], flags: MessageFlags.Ephemeral });
      },
    },
    {
      name: 'automod',
      description: 'Toggle/configure auto-moderation',
      ...modOnly,
      options: [
        { name: 'enabled', description: 'on or off', type: 5, required: false },
        {
          name: 'action',
          description: 'what happens when someone is rude',
          type: 3,
          required: false,
          choices: [
            { name: 'report (admin confirms â€” default)', value: 'report' },
            { name: 'auto-mute 10m (no confirmation)', value: 'mute' },
            { name: 'warn only', value: 'warn' },
            { name: 'nothing (log only)', value: 'log' },
          ],
        },
      ],
      run: async (interaction) => {
        const s = store.settings(interaction.guildId);
        store.initDefaults(store.guild(interaction.guildId));
        const en = interaction.options.getBoolean('enabled');
        const ac = interaction.options.getString('action');
        if (en !== null) s.automod.enabled = en;
        if (ac) s.automod.action = ac;
        store.save();
        await interaction.reply({
          embeds: [new EmbedBuilder().setTitle('ðŸ›¡ï¸ Automod').setColor(COLOR.info)
            .addFields({ name: 'enabled', value: String(s.automod.enabled), inline: true }, { name: 'action', value: s.automod.action, inline: true }, { name: 'words', value: String((s.automod.words || []).length), inline: true })],
          flags: MessageFlags.Ephemeral,
        });
      },
    },
    {
      name: 'badword',
      description: 'Manage the bad-word list',
      ...modOnly,
      options: [
        { name: 'add', description: 'add a word', type: 3, required: false },
        { name: 'remove', description: 'remove a word', type: 3, required: false },
      ],
      run: async (interaction) => {
        const s = store.settings(interaction.guildId);
        store.initDefaults(store.guild(interaction.guildId));
        const add = interaction.options.getString('add');
        const rem = interaction.options.getString('remove');
        let msg;
        if (add) {
          s.automod.words.push(add.toLowerCase());
          msg = `added \`${add.toLowerCase()}\``;
        } else if (rem) {
          const i = s.automod.words.indexOf(rem.toLowerCase());
          if (i >= 0) s.automod.words.splice(i, 1);
          msg = `removed \`${rem.toLowerCase()}\``;
        } else {
          msg = s.automod.words.map((w) => '`' + w + '`').join(', ') || '(empty)';
        }
        store.save();
        await interaction.reply({ content: msg.slice(0, 1900), flags: MessageFlags.Ephemeral });
      },
    },
    {
      name: 'ban',
      description: 'Ban a member',
      ...modOnly,
      options: [
        { name: 'user', type: 6, description: 'user to ban', required: true },
        { name: 'reason', type: 3, description: 'reason', required: false },
      ],
      run: async (interaction) => {
        const user = interaction.options.getUser('user');
        const reason = interaction.options.getString('reason') || 'no reason';
        const canAct = canBotAct(interaction.guild, PermissionFlagsBits.BanMembers);
        await interaction.deferReply(canAct ? undefined : { flags: MessageFlags.Ephemeral });
        if (!canAct) {
          const { sent } = await sendForApproval(interaction.client, interaction.guild, store.settings(interaction.guildId), { userId: user.id, by: interaction.user.id, byTag: true, reason: `BAN (requested): ${reason}` });
          return interaction.editReply({ content: sent ? `I lack **Ban** permission â€” sent to the admin channel for manual handling (approval #${'â€”'}).` : 'I lack **Ban** permission and no admin channel is set.' });
        }
        await interaction.guild.members.ban(user.id, { reason: `${interaction.user.tag}: ${reason}` }).catch((e) => e.message);
        guard.audit({ kind: 'mod', action: 'ban', mod: interaction.user.id, guild: interaction.guildId, target: user.id, reason });
        await interaction.editReply(`ðŸ”¨ banned <@${user.id}> â€” ${reason}`);
      },
    },
    {
      name: 'kick',
      description: 'Kick a member',
      ...modOnly,
      options: [
        { name: 'user', type: 6, description: 'user to kick', required: true },
        { name: 'reason', type: 3, description: 'reason', required: false },
      ],
      run: async (interaction) => {
        const user = interaction.options.getUser('user');
        const reason = interaction.options.getString('reason') || 'no reason';
        if (user.id === interaction.user.id) return interaction.reply({ content: 'you cannot kick yourself', flags: MessageFlags.Ephemeral });
        if (user.id === interaction.client.user.id) return interaction.reply({ content: 'I am not kicking myself', flags: MessageFlags.Ephemeral });
        const target = await fetchMember(interaction.guild, user.id);
        if (target && !target.kickable) return interaction.reply({ content: `cannot kick <@${user.id}> - their role is above mine`, flags: MessageFlags.Ephemeral });
        const canAct = canBotAct(interaction.guild, PermissionFlagsBits.KickMembers);
        await interaction.deferReply(canAct ? undefined : { flags: MessageFlags.Ephemeral });
        if (!canAct) {
          await sendForApproval(interaction.client, interaction.guild, store.settings(interaction.guildId), { userId: user.id, by: interaction.user.id, byTag: true, reason: `KICK (requested): ${reason}` });
          return interaction.editReply({ content: 'I lack **Kick** permission - sent to the admin channel instead.' });
        }
        const done = await interaction.guild.members.kick(user.id, `${interaction.user.tag}: ${reason}`).then(() => true).catch(() => false);
        guard.audit({ kind: 'mod', action: 'kick', mod: interaction.user.id, guild: interaction.guildId, target: user.id, reason, ok: done });
        await interaction.editReply(done ? `\uD83D\uDC7F kicked <@${user.id}> out of the server - ${reason}` : `\u274C failed to kick <@${user.id}> (check my role position)`);
      },
    },
    {
      name: "mute",
      description: 'Timeout a member',
      ...modOnly,
      options: [
        { name: 'user', type: 6, description: 'user', required: true },
        { name: 'duration', type: 3, description: 'e.g. 10m, 1h, 2d (default 10m)', required: false },
        { name: 'reason', type: 3, description: 'reason', required: false },
      ],
      run: async (interaction) => {
        const user = interaction.options.getUser('user');
        const dur = parseDuration(interaction.options.getString('duration')) || 600000;
        const reason = interaction.options.getString('reason') || 'no reason';
        const canAct = canBotAct(interaction.guild, PermissionFlagsBits.ModerateMembers);
        if (!canAct) {
          await interaction.deferReply({ flags: MessageFlags.Ephemeral });
          await sendForApproval(interaction.client, interaction.guild, store.settings(interaction.guildId), { userId: user.id, by: interaction.user.id, byTag: true, reason: `MUTE ${fmtDuration(dur)} (requested): ${reason}` });
          return interaction.editReply({ content: 'I lack **Moderate Members** â€” sent to the admin channel instead.' });
        }
        const member = await fetchMember(interaction.guild, user.id);
        if (!member) return interaction.reply({ content: 'member not found', flags: MessageFlags.Ephemeral });
        await interaction.deferReply();
        await member.timeout(dur, reason).catch(() => null);
        guard.audit({ kind: 'mod', action: 'mute', mod: interaction.user.id, guild: interaction.guildId, target: user.id, dur, reason });
        await interaction.editReply(`ðŸ”‡ muted <@${user.id}> for ${fmtDuration(dur)} â€” ${reason}`);
      },
    },
    {
      name: 'unmute',
      description: 'Remove timeout from a member',
      ...modOnly,
      options: [{ name: 'user', type: 6, description: 'user', required: true }],
      run: async (interaction) => {
        const member = await fetchMember(interaction.guild, interaction.options.getUser('user').id);
        await interaction.deferReply();
        if (member) await member.timeout(null).catch(() => null);
        guard.audit({ kind: 'mod', action: 'unmute', mod: interaction.user.id, guild: interaction.guildId, target: interaction.options.getUser('user').id });
        await interaction.editReply(`ðŸ”Š unmuted <@${member ? member.id : '?'}>`);
      },
    },
    {
      name: 'unban',
      description: 'Unban a user by ID',
      ...modOnly,
      options: [{ name: 'user_id', type: 3, description: 'user ID', required: true }],
      run: async (interaction) => {
        await interaction.deferReply();
        await interaction.guild.members.unban(interaction.options.getString('user_id')).catch(() => null);
        guard.audit({ kind: 'mod', action: 'unban', mod: interaction.user.id, guild: interaction.guildId, target: interaction.options.getString('user_id') });
        await interaction.editReply('âœ… unban attempted');
      },
    },
    {
      name: 'warn',
      description: 'Warn a member',
      ...modOnly,
      options: [
        { name: 'user', type: 6, description: 'user', required: true },
        { name: 'reason', type: 3, description: 'reason', required: true },
      ],
      run: async (interaction) => {
        const user = interaction.options.getUser('user');
        const reason = interaction.options.getString('reason');
        const { warnings } = store.addWarning(interaction.guildId, user.id, interaction.user.id, reason);
        guard.audit({ kind: 'mod', action: 'warn', mod: interaction.user.id, guild: interaction.guildId, target: user.id, reason });
        await interaction.reply(`âš ï¸ warned <@${user.id}> â€” ${reason} (total: ${warnings.length})`);
      },
    },
    {
      name: 'warnings',
      description: 'Show a member warnings',
      ...modOnly,
      options: [{ name: 'user', type: 6, description: 'user', required: true }],
      run: async (interaction) => {
        const uid = interaction.options.getUser('user').id;
        const list = store.getWarnings(interaction.guildId, uid);
        const em = new EmbedBuilder().setTitle(`âš ï¸ warnings â€” <@${uid}>`).setColor(COLOR.warn)
          .setDescription(list.length ? list.map((w, i) => `**${i + 1}.** ${w.reason} Â· <@${w.by}> Â· <t:${Math.floor(w.ts / 1000)}:R>`).join('\n').slice(0, 1900) : 'clean record ðŸŽ‰');
        await interaction.reply({ embeds: [em] });
      },
    },
    {
      name: 'clearwarnings',
      description: 'Clear a member warnings',
      ...modOnly,
      options: [{ name: 'user', type: 6, description: 'user', required: true }],
      run: async (interaction) => {
        const n = store.clearWarnings(interaction.guildId, interaction.options.getUser('user').id);
        await interaction.reply(`ðŸ§¹ cleared ${n} warning(s)`);
      },
    },
    {
      name: 'purge',
      description: 'Bulk delete messages in this channel (up to 200)',
      ...modOnly,
      options: [{ name: 'amount', type: 4, description: '1-200', required: true }],
      run: async (interaction) => {
        const n = Math.min(200, Math.max(1, interaction.options.getInteger('amount')));
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        // Discord only bulk-deletes messages younger than 14 days and at most 100
        // per call — so fetch, filter and delete in batches.
        let fetched = null;
        try { fetched = await interaction.channel.messages.fetch({ limit: n }); } catch (e) {
          return interaction.editReply({ content: 'cannot read this channel: ' + String(e.message || e).slice(0, 120) });
        }
        if (!fetched || !fetched.size) {
          return interaction.editReply({ content: 'nothing to delete' });
        }
        const cutoff = Date.now() - 14 * 24 * 60 * 60 * 1000;
        const deletable = fetched.filter((m) => !m.pinned && m.createdTimestamp > cutoff);
        let deleted = 0;
        for (let i = 0; i < deletable.size; i += 100) {
          const chunk = deletable.slice(i, i + 100);
          try {
            const res = await interaction.channel.bulkDelete(chunk, true);
            deleted += res ? res.size : 0;
          } catch (e) {
            console.error('[mod] clear batch failed:', e.message);
          }
        }
        const skipped = fetched.size - deletable.size;
        guard.audit({ kind: 'mod', action: 'clear', mod: interaction.user.id, guild: interaction.guildId, channel: interaction.channelId, requested: n, deleted, skipped });
        await interaction.editReply({ content: `deleted ${deleted} message(s)` + (skipped > 0 ? ` · ${skipped} skipped (pinned or older than 14 days)` : '') });
      },
    },
    {
      name: 'slowmode',
      description: 'Set channel slowmode seconds',
      ...modOnly,
      options: [{ name: 'seconds', type: 4, description: '0 to disable, max 21600', required: true }],
      run: async (interaction) => {
        const n = Math.min(21600, Math.max(0, interaction.options.getInteger('seconds')));
        await interaction.deferReply();
        await interaction.channel.setRateLimitPerUser(n).catch(() => null);
        await interaction.editReply(`ðŸ¢ slowmode: ${n}s`);
      },
    },
    {
      name: 'lock',
      description: 'Lock the channel (deny everyone send)',
      ...modOnly,
      run: async (interaction) => {
        await interaction.deferReply();
        await interaction.channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: false }).catch(() => null);
        await interaction.editReply('ðŸ”’ channel locked');
      },
    },
    {
      name: 'unlock',
      description: 'Unlock the channel',
      ...modOnly,
      run: async (interaction) => {
        await interaction.deferReply();
        await interaction.channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: null }).catch(() => null);
        await interaction.editReply('ðŸ”“ channel unlocked');
      },
    },
    {
      name: 'modreport',
      description: 'Report a user to the admin approval channel',
      options: [
        { name: 'user', type: 6, description: 'user to report', required: true },
        { name: 'reason', type: 3, description: 'why', required: true },
      ],
      dm_permission: false,
      run: async (interaction) => {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        const { pending, sent } = await sendForApproval(interaction.client, interaction.guild, store.settings(interaction.guildId), { userId: interaction.options.getUser('user').id, by: interaction.user.id, byTag: true, reason: 'REPORT: ' + interaction.options.getString('reason') });
        await interaction.editReply({ content: sent ? `ðŸ“¨ report filed â€” admins will review (approval #${pending.id}).` : 'âš ï¸ no admin channel configured â€” ask an admin to run /modsetup.' });
      },
    },
    {
      name: 'pending',
      description: 'List pending approvals',
      ...modOnly,
      run: async (interaction) => {
        const list = store.listPending(interaction.guildId);
        await interaction.reply({ content: list.length ? list.map((p) => `**#${p.id}** <@${p.userId}> â€” ${String(p.reason).slice(0, 120)}`).join('\n').slice(0, 1900) : 'no pending approvals ðŸŽ‰', flags: MessageFlags.Ephemeral });
      },
    },
    {
      name: 'role',
      description: 'Add or remove a role from a member',
      ...modOnly,
      options: [
        { name: 'action', type: 3, description: 'add or remove', required: true, choices: [{ name: 'add', value: 'add' }, { name: 'remove', value: 'remove' }] },
        { name: 'user', type: 6, description: 'target user', required: true },
        { name: 'role', type: 8, description: 'role to add/remove', required: true },
        { name: 'reason', type: 3, description: 'reason', required: false },
      ],
      run: async (interaction) => {
        const action = interaction.options.getString('action');
        const user = interaction.options.getUser('user');
        const role = interaction.options.getRole('role');
        const reason = interaction.options.getString('reason') || 'no reason';

        if (user.id === interaction.client.user.id) return interaction.reply({ content: 'I cannot modify my own roles', flags: MessageFlags.Ephemeral });
        if (role.managed) return interaction.reply({ content: 'cannot modify managed role (integration/bot)', flags: MessageFlags.Ephemeral });
        if (role.position >= interaction.guild.members.me.roles.highest.position) return interaction.reply({ content: 'role is higher than my highest role', flags: MessageFlags.Ephemeral });
        if (interaction.member.roles.highest.position <= role.position && interaction.user.id !== interaction.guild.ownerId) return interaction.reply({ content: 'your highest role is below this role', flags: MessageFlags.Ephemeral });

        const canAct = canBotAct(interaction.guild, PermissionFlagsBits.ManageRoles);
        await interaction.deferReply(canAct ? undefined : { flags: MessageFlags.Ephemeral });

        if (!canAct) {
          await sendForApproval(interaction.client, interaction.guild, store.settings(interaction.guildId), { userId: user.id, by: interaction.user.id, byTag: true, reason: `ROLE ${action.toUpperCase()} ${role.name} (requested): ${reason}` });
          return interaction.editReply({ content: 'I lack **Manage Roles** permission — sent to admin channel.' });
        }

        const member = await fetchMember(interaction.guild, user.id);
        if (!member) return interaction.editReply({ content: 'user not found in this server', flags: MessageFlags.Ephemeral });

        if (action === 'add') {
          if (member.roles.cache.has(role.id)) return interaction.editReply({ content: `user already has ${role.name}` });
          await member.roles.add(role, `${interaction.user.tag}: ${reason}`).catch((e) => e.message);
        } else {
          if (!member.roles.cache.has(role.id)) return interaction.editReply({ content: `user does not have ${role.name}` });
          await member.roles.remove(role, `${interaction.user.tag}: ${reason}`).catch((e) => e.message);
        }

        guard.audit({ kind: 'mod', action: 'role_' + action, mod: interaction.user.id, guild: interaction.guildId, target: user.id, role: role.id, reason });
        await interaction.editReply(`âœ… ${action === 'add' ? 'added' : 'removed'} <@&${role.id}> to/from <@${user.id}> â€” ${reason}`);
      },
    },
  ];
  return RAW.map((c) => ui.withEmoji(c, 'mod'));
}

async function handleButton(interaction) {
  const [tag, action, idStr] = interaction.customId.split(':');
  if (tag !== 'modapp') return false;
  const gid = interaction.guildId;
  const settings = store.settings(gid);
  if (!isMod(interaction.member, settings)) {
    await interaction.reply({ content: 'only mods can approve.', flags: MessageFlags.Ephemeral });
    return true;
  }
  const id = parseInt(idStr, 10);
  // Acknowledge the button before any Discord API work so the token cannot
  // expire while the punishment is being applied.
  await interaction.deferUpdate();
  // lock the approval so a double click cannot apply the punishment twice
  return guard.withLock('pending:' + gid + ':' + id, async () => {
    const pending = store.resolvePending(gid, id, action === 'dismiss' ? 'dismissed' : 'approved', interaction.user.id);
    if (!pending) {
      await interaction.followUp({ content: 'already handled.', flags: MessageFlags.Ephemeral });
      return true;
    }
    const result = await applyPunishment(interaction, action, pending);
    guard.audit({ kind: 'mod', action: 'approval-' + action, mod: interaction.user.id, guild: gid, pending: id, ok: result.ok, what: result.what || result.why });
    const em = EmbedBuilder.from(interaction.message.embeds[0])
      .setColor(result.ok ? COLOR.ok : COLOR.bad)
      .addFields({ name: 'result', value: `${action} â†’ ${result.ok ? 'âœ… ' + result.what : 'âŒ ' + result.why} (by <@${interaction.user.id}>)`, inline: false });
    await interaction.editReply({ embeds: [em], components: [] }).catch(() => {});
    return true;
  });
}

function peekSettings(gid) {
  const g = store.peek(gid);
  if (!g || !g.settings) return null;
  return g.settings;
}

async function handleMessage(client, message) {
    if (!message.guild || message.author.bot) return;
    const settings = peekSettings(message.guild.id);
    if (!settings) return;
    const hit = checkMessage(message.content, settings);
    if (!hit) return;
  const action = settings.automod.action;
  try {
    await message.delete();
  } catch {}
  if (action === 'report') {
    await sendForApproval(client, message.guild, settings, { userId: message.author.id, by: message.author.id, byTag: false, reason: `AUTOMOD: said \`${hit}\` â€” message removed` });
  } else if (action === 'mute') {
    if (canBotAct(message.guild, PermissionFlagsBits.ModerateMembers)) {
      const member = await message.guild.members.fetch(message.author.id).catch(() => null);
      if (member) await member.timeout(600000, 'automod: rude language').catch(() => null);
      store.addWarning(message.guild.id, message.author.id, client.user.id, `automod mute: ${hit}`);
    } else {
      await sendForApproval(client, message.guild, settings, { userId: message.author.id, by: message.author.id, byTag: false, reason: `AUTOMOD: said \`${hit}\` (bot cannot mute â€” no permission)` });
    }
  } else if (action === 'warn') {
    const { warnings } = store.addWarning(message.guild.id, message.author.id, client.user.id, `automod: ${hit}`);
    const dm = await message.author.createDM().catch(() => null);
    if (dm) await dm.send(`âš ï¸ warned in **${message.guild.name}** for rude language (warning ${warnings.length})`).catch(() => {});
  }
}

module.exports = { defineCommands, handleButton, handleMessage, sendForApproval, isMod };

