'use strict';

const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require('discord.js');

const COLORS = { ok: 0x8b5cf6, bad: 0xef4444, info: 0x22d3ee, warn: 0xf59e0b, gold: 0xfbbf24 };

const EMOJI = {
  panel: '\u{1F6F0}\uFE0F',
  deobfuscate: '\u{1F9EC}',
  obfuscate: '\u{1F6E1}\uFE0F',
  detect: '\u{1F50D}',
  getsource: '\u{1F4E5}',
  engines: '\u{1F9E9}',
  status: '\u{1F4CA}',
  cleancode: '\u2728',
  aideobf: '\u{1F9E0}',
  beautify: '\u{1F9F9}',
  correct: '\u{1FA7A}',
  invite: '\u{1F517}',
  botinfo: '\u{1F916}',
  roll: '\u{1F3B2}',
  choose: '\u{1F3AF}',
  timer: '\u23F1\uFE0F',
  servericon: '\u{1F5BC}\uFE0F',
  lockengine: '\u{1F512}',
  unlockengine: '\u{1F513}',
  lockedengines: '\u{1F6AB}',
  help: '\u{1F4D6}',
  modsetup: '\u{1F6E0}\uFE0F',
  automod: '\u{1F6E1}\uFE0F',
  badword: '\u{1F92C}',
  ban: '\u{1F528}',
  kick: '\u{1F462}',
  mute: '\u{1F507}',
  unmute: '\u{1F50A}',
  unban: '\u{1F54A}\uFE0F',
  warn: '\u26A0\uFE0F',
  warnings: '\u{1F4CB}',
  clearwarnings: '\u{1F9FD}',
  clear: '\u{1F5D1}\uFE0F',
  slowmode: '\u{1F422}',
  lock: '\u{1F512}',
  unlock: '\u{1F513}',
  modreport: '\u{1F4E8}',
  pending: '\u{1F4E5}',
  balance: '\u{1F4B0}',
  daily: '\u{1F381}',
  work: '\u{1F4BC}',
  beg: '\u{1F64F}',
  crime: '\u{1F4A3}',
  rob: '\u{1F977}',
  pay: '\u{1F4B8}',
  deposit: '\u{1F3E6}',
  withdraw: '\u{1F3E7}',
  shop: '\u{1F6D2}',
  buy: '\u{1F6CD}\uFE0F',
  inventory: '\u{1F392}',
  gamble: '\u{1F3B0}',
  coinflip: '\u{1FA99}',
  dice: '\u{1F3B2}',
  slots: '\u{1F352}',
  roulette: '\u{1F3A1}',
  lottery: '\u{1F39F}\uFE0F',
  blackjack: '\u{1F0CF}',
  highlow: '\u{1F4C8}',
  '8ball': '\u{1F52E}',
  rps: '\u270C\uFE0F',
  ship: '\u{1F49E}',
  rate: '\u2B50',
  joke: '\u{1F602}',
  trivia: '\u2753',
  say: '\u{1F4AC}',
  reverse: '\u{1F501}',
  ping: '\u{1F3D3}',
  serverinfo: '\u{1F3F0}',
  userinfo: '\u{1F464}',
  avatar: '\u{1FA9F}',
  poll: '\u{1F5F3}\uFE0F',
  remind: '\u23F0',
  uptime: '\u231B',
  stats: '\u{1F4C8}',
};

const FALLBACK = { mod: '\u{1F6E1}\uFE0F', eco: '\u{1F4B0}', fun: '\u{1F389}', deobf: '\u{1F9EC}' };

function withEmoji(cmd, category) {
  const e = EMOJI[cmd.name] || FALLBACK[category || ''] || '\u2699\uFE0F';
  const desc = String(cmd.description || '');
  if (!desc || desc.startsWith(e)) return cmd;
  return { ...cmd, description: (e + ' ' + desc).slice(0, 100) };
}

function fmtDur(ms) {
  if (ms < 1000) return Math.round(ms) + 'ms';
  if (ms < 60000) return (ms / 1000).toFixed(1) + 's';
  if (ms < 3600000) return Math.floor(ms / 60000) + 'm ' + Math.round((ms % 60000) / 1000) + 's';
  return Math.floor(ms / 3600000) + 'h ' + Math.floor((ms % 3600000) / 60000) + 'm';
}

function brandEmbed(client, title, color) {
  const em = new EmbedBuilder().setTitle(title).setColor(color).setTimestamp();
  if (client && client.user) {
    const av = client.user.displayAvatarURL({ size: 128 });
    em.setAuthor({ name: client.user.username + ' control center', iconURL: av });
    em.setThumbnail(av);
    em.setFooter({ text: 'Leviathan \u00B7 /panel opens the control center', iconURL: av });
  } else {
    em.setFooter({ text: 'Leviathan' });
  }
  return em;
}

function progressBar(pct, size) {
  const n = Math.max(1, size || 12);
  const filled = Math.round((Math.max(0, Math.min(100, pct)) / 100) * n);
  return '\u25B0'.repeat(filled) + '\u25B1'.repeat(n - filled);
}

// Panel rows: 5 buttons per action row (Discord limit) + an info select.
function panelRows(owner) {
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('panel:deobf').setLabel('Deobfuscate').setEmoji('\u{1F9EC}').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('panel:obfuscate').setLabel('Obfuscate').setEmoji('\u{1F6E1}\uFE0F').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('panel:detect').setLabel('Detect').setEmoji('\u{1F50D}').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('panel:beautify').setLabel('Beautify').setEmoji('\u{1F9F9}').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('panel:correct').setLabel('Correct').setEmoji('\u{1FA7A}').setStyle(ButtonStyle.Secondary)
    ),
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('panel:engines').setLabel('Engines').setEmoji('\u{1F9E9}').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('panel:status').setLabel('Status').setEmoji('\u{1F4CA}').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('panel:history').setLabel('History').setEmoji('\u{1F4DC}').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('panel:commands').setLabel('Commands').setEmoji('\u{1F4CB}').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('panel:help').setLabel('Help').setEmoji('\u{1F4D6}').setStyle(ButtonStyle.Secondary)
    ),
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('panel:audit').setLabel('Audit').setEmoji('\u{1F6E1}').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('panel:refresh').setLabel('Refresh').setEmoji('\u{1F504}').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('panel:invite').setLabel('Invite').setEmoji('\u{1F517}').setStyle(ButtonStyle.Secondary)
    ),
    new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('panel:info')
        .setPlaceholder('ℹ️ Panel info — protection layers, engines, limits')
        .addOptions(
          { label: '🛡️ Protection layers', description: 'What the obfuscator applies (string VM, blending, anti-tamper)', value: 'protection' },
          { label: '🧩 Engine bay', description: 'Every deobfuscation engine and its state', value: 'engines' },
          { label: '📊 Live status', description: 'Queues, memory, uptime, limits', value: 'status' },
          { label: '🎯 Engine guide', description: 'Which engine to pick for which protection', value: 'guide' }
        )
    ),
  ];
}

// A link row needs the real client id — filled in by the bot at runtime.
function inviteRow(clientId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('panel:invite')
      .setLabel('Invite me')
      .setEmoji('\u{1F517}')
      .setStyle(ButtonStyle.Link)
      .setURL('https://discord.com/oauth2/authorize?client_id=' + clientId + '&permissions=1099780063422&scope=bot%20applications.commands')
  );
}

module.exports = { COLORS, EMOJI, withEmoji, fmtDur, brandEmbed, progressBar, panelRows, inviteRow };
