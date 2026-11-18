'use strict';

const { EmbedBuilder, MessageFlags } = require('discord.js');
const store = require('./store');
const ui = require('./ui');
const guard = require('./guard');

const COLOR = { info: 0x22d3ee, ok: 0x34d399, warn: 0xf59e0b, bad: 0xef4444, gold: 0xfbbf24 };

const SHOP = [
  { id: 'laptop', name: '💻 Laptop', price: 750, desc: 'for hacking (flavor)' },
  { id: 'fishrod', name: '🎣 Fishing rod', price: 400, desc: 'work bonus +$15' },
  { id: 'detector', name: '📡 Detector', price: 1200, desc: 'rob protection 50%' },
  { id: 'vault', name: '🏦 Vault', price: 3000, desc: 'rob protection 90%' },
  { id: 'charm', name: '🍀 Lucky charm', price: 2000, desc: '+5% gamble winnings' },
];

const JOKES = [
  'Why do programmers prefer dark mode? Because light attracts bugs.',
  'A SQL query walks into a bar, goes up to two tables and asks: can I join you?',
  'There are 10 types of people: those who understand binary and those who don\'t.',
  'I would tell you a UDP joke but you might not get it.',
  'Why did the obfuscator cross the road? Nobody knows, the source is unreadable.',
  'MoonSec is like an onion — it has layers, and it makes everyone cry.',
  'Luraph devirtualized my soul. It took 2 minutes.',
  'Debugging: being the detective in a crime movie where you are also the murderer.',
];

const TRIVIA = [
  { q: 'What does "VM" stand for in VM obfuscation?', a: ['virtual machine'] },
  { q: 'Which Lua version is Roblox Luau based on?', a: ['lua 5.1', '5.1'] },
  { q: 'What opcode prefix marks Luraph protection?', a: ['lph', 'lph_'] },
  { q: 'What does HTTP stand for?', a: ['hypertext transfer protocol'] },
  { q: 'How many bits in a byte?', a: ['8', 'eight'] },
  { q: 'What year was Roblox released?', a: ['2006'] },
  { q: 'What does "devirtualization" undo?', a: ['virtualization', 'vm obfuscation', 'virtualisation'] },
  { q: 'Largest planet in our solar system?', a: ['jupiter'] },
];

const EIGHTBALL = ['yes, definitely', 'no doubt about it', 'ask again later', 'absolutely not', 'signs point to yes', 'my sources say no', '100% my brother', 'the obfuscator says no', 'deobfuscate your future first', 'it is certain', 'very doubtful', 'maybe — run /detect on your life'];

function rand(n) {
  return Math.floor(Math.random() * n);
}

function pick(arr) {
  return arr[rand(arr.length)];
}

function shopList() {
  return SHOP.map((s) => `**${s.name}** — $${s.price.toLocaleString()} · ${s.desc}`).join('\n');
}

function hasItem(e, id) {
  return (e.items || []).includes(id);
}

function defineCommands() {
  const eco = { dm_permission: false };
  const RAW = [
    { name: 'balance', description: 'Show your wallet + bank', ...eco, run: (i) => i.reply({ embeds: [new EmbedBuilder().setTitle('💰 Balance').setColor(COLOR.gold).addFields({ name: 'wallet', value: `$${store.getBalance(i.guildId, i.user.id).bal.toLocaleString()}`, inline: true }, { name: 'bank', value: `$${store.getBalance(i.guildId, i.user.id).bank.toLocaleString()}`, inline: true })] }) },
    {
      name: 'daily', description: 'Claim daily reward ($250 + streak bonus)', ...eco,
      run: async (i) => guard.withLock('daily:' + i.guildId + ':' + i.user.id, async () => {
        const e = store.getBalance(i.guildId, i.user.id);
        const now = Date.now();
        if (now - e.lastDaily < 86400000) {
          const left = 86400000 - (now - e.lastDaily);
          return i.reply({ content: `⏳ daily ready in ${Math.floor(left / 3600000)}h ${Math.floor((left % 3600000) / 60000)}m`, flags: MessageFlags.Ephemeral });
        }
        if (now - e.lastDaily < 172800000) e.streak = (e.streak || 0) + 1;
        else e.streak = 1;
        e.lastDaily = now;
        const amount = 250 + Math.min(500, (e.streak - 1) * 25);
        e.bal += amount;
        store.saveBalance();
        guard.audit({ kind: 'econ', action: 'daily', user: i.user.id, guild: i.guildId, amount, streak: e.streak });
        await i.reply(`🎁 daily claimed: **$${amount}** (streak ${e.streak}🔥) — wallet $${e.bal.toLocaleString()}`);
      }),
    },
    {
      name: 'work', description: 'Work for money (cooldown 5m)', ...eco,
      run: async (i) => guard.withLock('work:' + i.guildId + ':' + i.user.id, async () => {
        const e = store.getBalance(i.guildId, i.user.id);
        const now = Date.now();
        if (now - e.lastWork < 300000) return i.reply({ content: `⏳ tired — next shift in ${Math.ceil((300000 - (now - e.lastWork)) / 60000)}m`, flags: MessageFlags.Ephemeral });
        e.lastWork = now;
        let amount = 80 + rand(120);
        if (hasItem(e, 'fishrod')) amount += 15;
        e.bal += amount;
        store.saveBalance();
        guard.audit({ kind: 'econ', action: 'work', user: i.user.id, guild: i.guildId, amount });
        await i.reply(`🔧 you deobfuscated a script for a client: **+$${amount}** — wallet $${e.bal.toLocaleString()}`);
      }),
    },
    {
      name: 'beg', description: 'Beg for money (cooldown 1m)', ...eco,
      run: async (i) => guard.withLock('beg:' + i.guildId + ':' + i.user.id, async () => {
        const e = store.getBalance(i.guildId, i.user.id);
        const now = Date.now();
        if (now - e.lastBeg < 60000) return i.reply({ content: '⏳ beg again in a minute', flags: MessageFlags.Ephemeral });
        e.lastBeg = now;
        if (Math.random() < 0.35) return i.reply('❌ they gave you nothing but advice: "learn Lua"');
        const amount = 5 + rand(40);
        e.bal += amount;
        store.saveBalance();
        guard.audit({ kind: 'econ', action: 'beg', user: i.user.id, guild: i.guildId, amount });
        await i.reply(`🤲 someone pitied you: **+$${amount}**`);
      }),
    },
    {
      name: 'crime', description: 'Commit a crime (risk it all, cooldown 3m)', ...eco,
      run: async (i) => guard.withLock('crime:' + i.guildId + ':' + i.user.id, async () => {
        const e = store.getBalance(i.guildId, i.user.id);
        const now = Date.now();
        if (now - e.lastCrime < 180000) return i.reply({ content: `⏳ lay low for ${Math.ceil((180000 - (now - e.lastCrime)) / 60000)}m`, flags: MessageFlags.Ephemeral });
        e.lastCrime = now;
        if (Math.random() < 0.45) {
          const loss = Math.min(e.bal, 50 + rand(150));
          e.bal -= loss;
          store.saveBalance();
          guard.audit({ kind: 'econ', action: 'crime-fail', user: i.user.id, guild: i.guildId, loss });
          return i.reply(`🚔 caught! fined **-$${loss}** — wallet $${e.bal.toLocaleString()}`);
        }
        const gain = 150 + rand(450);
        e.bal += gain;
        store.saveBalance();
        guard.audit({ kind: 'econ', action: 'crime', user: i.user.id, guild: i.guildId, gain });
        await i.reply(`😈 cracked a moonsec license server: **+$${gain}** — wallet $${e.bal.toLocaleString()}`);
      }),
    },
    {
      name: 'rob', description: 'Rob another user (50/50, they can be protected)', ...eco,
      options: [{ name: 'user', type: 6, description: 'victim', required: true }],
      run: async (i) => guard.withLock('rob:' + i.guildId + ':' + i.user.id, async () => {
        const victimId = i.options.getUser('user').id;
        if (victimId === i.user.id) return i.reply({ content: 'robbing yourself is just a withdrawal', flags: MessageFlags.Ephemeral });
        if (victimId === i.client.user.id) return i.reply('😅 I keep my tokens in a vault, nice try');
        const me = store.getBalance(i.guildId, i.user.id);
        const victim = store.getBalance(i.guildId, victimId);
        const now = Date.now();
        if (now - (me.lastRob || 0) < 300000) return i.reply({ content: '⏳ rob cooldown 5m', flags: MessageFlags.Ephemeral });
        me.lastRob = now;
        let protect = 0;
        if (hasItem(victim, 'detector')) protect = Math.max(protect, 0.5);
        if (hasItem(victim, 'vault')) protect = Math.max(protect, 0.9);
        store.saveBalance();
        if (Math.random() < protect) { guard.audit({ kind: 'econ', action: 'rob-blocked', user: i.user.id, guild: i.guildId, victim: victimId }); return i.reply(`🛡️ <@${victimId}>'s gear blocked you`); }
        if (Math.random() < 0.5) { guard.audit({ kind: 'econ', action: 'rob-fail', user: i.user.id, guild: i.guildId, victim: victimId }); return i.reply('🚫 failed — ran away with nothing'); }
        const steal = Math.min(victim.bal, 20 + rand(180));
        victim.bal -= steal;
        me.bal += steal;
        store.saveBalance();
        guard.audit({ kind: 'econ', action: 'rob', user: i.user.id, guild: i.guildId, victim: victimId, steal });
        await i.reply(`💸 robbed <@${victimId}> for **$${steal}**`);
      }),
    },
    {
      name: 'pay', description: 'Pay another user', ...eco,
      options: [
        { name: 'user', type: 6, description: 'recipient', required: true },
        { name: 'amount', type: 4, description: 'amount', required: true },
      ],
      run: async (i) => {
        const amount = Math.max(1, i.options.getInteger('amount'));
        const me = store.getBalance(i.guildId, i.user.id);
        if (me.bal < amount) return i.reply({ content: 'insufficient funds', flags: MessageFlags.Ephemeral });
        const other = store.getBalance(i.guildId, i.options.getUser('user').id);
        me.bal -= amount;
        other.bal += amount;
        store.saveBalance();
        await i.reply(`✅ paid <@${i.options.getUser('user').id}> $${amount.toLocaleString()}`);
      },
    },
    {
      name: 'deposit', description: 'Deposit to bank', ...eco,
      options: [{ name: 'amount', type: 4, description: 'amount (0 = all)', required: true }],
      run: async (i) => {
        const e = store.getBalance(i.guildId, i.user.id);
        const amount = i.options.getInteger('amount') === 0 ? e.bal : Math.min(e.bal, i.options.getInteger('amount'));
        if (amount <= 0) return i.reply({ content: 'nothing to deposit', flags: MessageFlags.Ephemeral });
        e.bal -= amount;
        e.bank += amount;
        store.saveBalance();
        await i.reply(`🏦 deposited $${amount.toLocaleString()} — bank $${e.bank.toLocaleString()}`);
      },
    },
    {
      name: 'withdraw', description: 'Withdraw from bank', ...eco,
      options: [{ name: 'amount', type: 4, description: 'amount (0 = all)', required: true }],
      run: async (i) => {
        const e = store.getBalance(i.guildId, i.user.id);
        const amount = i.options.getInteger('amount') === 0 ? e.bank : Math.min(e.bank, i.options.getInteger('amount'));
        if (amount <= 0) return i.reply({ content: 'bank is empty', flags: MessageFlags.Ephemeral });
        e.bank -= amount;
        e.bal += amount;
        store.saveBalance();
        await i.reply(`🏧 withdrew $${amount.toLocaleString()} — wallet $${e.bal.toLocaleString()}`);
      },
    },
    { name: 'shop', description: 'Browse the shop', ...eco, run: (i) => i.reply({ embeds: [new EmbedBuilder().setTitle('🛒 Shop').setColor(COLOR.info).setDescription(shopList() + '\n\nrob protection stacks the strongest item only')] }) },
    {
      name: 'buy', description: 'Buy an item', ...eco,
      options: [{ name: 'item', type: 3, description: 'laptop / fishrod / detector / vault / charm', required: true }],
      run: async (i) => {
        const item = SHOP.find((s) => s.id === i.options.getString('item').toLowerCase());
        if (!item) return i.reply({ content: 'unknown item — check /shop', flags: MessageFlags.Ephemeral });
        const e = store.getBalance(i.guildId, i.user.id);
        if (hasItem(e, item.id)) return i.reply({ content: 'you already own that', flags: MessageFlags.Ephemeral });
        if (e.bal < item.price) return i.reply({ content: `need $${item.price.toLocaleString()}, you have $${e.bal.toLocaleString()}`, flags: MessageFlags.Ephemeral });
        e.bal -= item.price;
        if (!e.items) e.items = [];
        e.items.push(item.id);
        store.saveBalance();
        await i.reply(`🛍️ bought ${item.name} — ${item.desc}`);
      },
    },
    {
      name: 'inventory', description: 'Show your items', ...eco,
      run: async (i) => {
        const e = store.getBalance(i.guildId, i.user.id);
        const items = (e.items || []).map((id) => (SHOP.find((s) => s.id === id) || {}).name || id);
        await i.reply({ embeds: [new EmbedBuilder().setTitle('🎒 Inventory').setColor(COLOR.info).setDescription(items.length ? items.join('\n') : 'empty — visit /shop')] });
      },
    },
    {
      name: 'gamble', description: 'Gamble an amount (49% double, with charm bonus)', ...eco,
      options: [{ name: 'amount', type: 4, description: 'amount (0 = all-in)', required: true }],
      run: async (i) => {
        const e = store.getBalance(i.guildId, i.user.id);
        const amount = i.options.getInteger('amount') === 0 ? e.bal : Math.min(e.bal, i.options.getInteger('amount'));
        if (amount <= 0) return i.reply({ content: 'you have nothing to gamble', flags: MessageFlags.Ephemeral });
        const winChance = hasItem(e, 'charm') ? 0.52 : 0.49;
        if (Math.random() < winChance) {
          const bonus = hasItem(e, 'charm') ? Math.floor(amount * 0.05) : 0;
          e.bal += amount + bonus;
          store.saveBalance();
          await i.reply(`🎲 **WIN** +$${(amount + bonus).toLocaleString()}${bonus ? ' (charm bonus)' : ''} — wallet $${e.bal.toLocaleString()}`);
        } else {
          e.bal -= amount;
          store.saveBalance();
          await i.reply(`💀 **LOST** -$${amount.toLocaleString()} — wallet $${e.bal.toLocaleString()}`);
        }
      },
    },
    {
      name: 'coinflip', description: 'Bet on heads or tails', ...eco,
      options: [
        { name: 'side', type: 3, description: 'heads / tails', required: true, choices: [{ name: 'heads', value: 'heads' }, { name: 'tails', value: 'tails' }] },
        { name: 'amount', type: 4, description: 'bet', required: true },
      ],
      run: async (i) => {
        const e = store.getBalance(i.guildId, i.user.id);
        const amount = Math.min(e.bal, Math.max(1, i.options.getInteger('amount')));
        if (amount <= 0) return i.reply({ content: 'nothing to bet', flags: MessageFlags.Ephemeral });
        const side = i.options.getString('side');
        const result = Math.random() < 0.5 ? 'heads' : 'tails';
        if (result === side) {
          e.bal += amount;
          store.saveBalance();
          await i.reply(`🪙 ${result} — **WIN** +$${amount.toLocaleString()}`);
        } else {
          e.bal -= amount;
          store.saveBalance();
          await i.reply(`🪙 ${result} — **LOST** -$${amount.toLocaleString()}`);
        }
      },
    },
    {
      name: 'dice', description: 'Roll 2d6 — 7+ wins, doubles x3', ...eco,
      options: [{ name: 'amount', type: 4, description: 'bet', required: true }],
      run: async (i) => {
        const e = store.getBalance(i.guildId, i.user.id);
        const amount = Math.min(e.bal, Math.max(1, i.options.getInteger('amount')));
        const d1 = 1 + rand(6);
        const d2 = 1 + rand(6);
        const sum = d1 + d2;
        let payout = 0;
        let msg = `🎲 ${d1} + ${d2} = **${sum}** — `;
        if (d1 === d2) {
          payout = amount * 3;
          msg += `DOUBLES! **x3 WIN** +$${(payout - amount).toLocaleString()}`;
        } else if (sum >= 7) {
          payout = amount * 2;
          msg += `**WIN** +$${amount.toLocaleString()}`;
        } else {
          payout = 0;
          msg += `**LOST** -$${amount.toLocaleString()}`;
        }
        e.bal += payout - amount;
        store.saveBalance();
        await i.reply(msg);
      },
    },
    {
      name: 'slots', description: 'Spin the slots', ...eco,
      options: [{ name: 'amount', type: 4, description: 'bet', required: true }],
      run: async (i) => {
        const e = store.getBalance(i.guildId, i.user.id);
        const amount = Math.min(e.bal, Math.max(1, i.options.getInteger('amount')));
        const symbols = ['🍒', '🍋', '🔔', '💎', '7️⃣', '⭐'];
        const reel = [pick(symbols), pick(symbols), pick(symbols)];
        let payout = 0;
        let note = 'no match';
        if (reel[0] === reel[1] && reel[1] === reel[2]) {
          payout = reel[0] === '💎' ? amount * 10 : reel[0] === '7️⃣' ? amount * 7 : amount * 4;
          note = 'JACKPOT LINE!';
        } else if (reel[0] === reel[1] || reel[1] === reel[2] || reel[0] === reel[2]) {
          payout = amount * 2;
          note = 'pair!';
        }
        e.bal += payout - amount;
        store.saveBalance();
        await i.reply(`${reel.join(' ')} — ${payout ? `**${note} WIN** +$${(payout - amount).toLocaleString()}` : `**LOST** -$${amount.toLocaleString()}`}`);
      },
    },
    {
      name: 'roulette', description: 'Bet on a roulette color/number', ...eco,
      options: [
        { name: 'bet', type: 3, description: 'red / black / green / a number 0-36', required: true },
        { name: 'amount', type: 4, description: 'bet', required: true },
      ],
      run: async (i) => {
        const e = store.getBalance(i.guildId, i.user.id);
        const amount = Math.min(e.bal, Math.max(1, i.options.getInteger('amount')));
        const n = rand(37);
        const color = n === 0 ? 'green' : n % 2 === 0 ? 'black' : 'red';
        const bet = i.options.getString('bet').toLowerCase();
        let payout = 0;
        if (bet === color) payout = amount * (color === 'green' ? 14 : 2);
        else if (/^\d+$/.test(bet) && parseInt(bet, 10) === n) payout = amount * 36;
        e.bal += payout - amount;
        store.saveBalance();
        const em = new EmbedBuilder().setTitle('🎡 Roulette').setColor(payout ? COLOR.ok : COLOR.bad)
          .setDescription(`ball: **${n} ${color}**\n${payout ? `WIN +$${(payout - amount).toLocaleString()}` : `LOST -$${amount.toLocaleString()}`}\nwallet: $${e.bal.toLocaleString()}`);
        await i.reply({ embeds: [em] });
      },
    },
    {
      name: 'lottery', description: 'Buy a lottery ticket, draw is instant (1-50)', ...eco,
      options: [{ name: 'number', type: 4, description: 'pick 1-50', required: true }],
      run: async (i) => {
        const e = store.getBalance(i.guildId, i.user.id);
        const ticket = 50;
        if (e.bal < ticket) return i.reply({ content: 'ticket costs $50', flags: MessageFlags.Ephemeral });
        const pickN = i.options.getInteger('number');
        if (pickN < 1 || pickN > 50) return i.reply({ content: 'pick 1-50', flags: MessageFlags.Ephemeral });
        e.bal -= ticket;
        const winning = 1 + rand(50);
        store.saveBalance();
        if (winning === pickN) {
          const prize = 2500;
          e.bal += prize;
          store.saveBalance();
          await i.reply(`🎟️ winning number: **${winning}** — 🎉 JACKPOT +$${prize.toLocaleString()}!`);
        } else {
          await i.reply(`🎟️ winning number: **${winning}** — no luck (was off by ${Math.abs(winning - pickN)})`);
        }
      },
    },
    {
      name: 'blackjack', description: 'Instant blackjack vs dealer', ...eco,
      options: [{ name: 'amount', type: 4, description: 'bet', required: true }],
      run: async (i) => {
        const e = store.getBalance(i.guildId, i.user.id);
        const amount = Math.min(e.bal, Math.max(1, i.options.getInteger('amount')));
        const draw = () => 1 + rand(13);
        const handVal = (a, b) => {
          const v = (x) => (x > 10 ? 10 : x === 1 ? 11 : x);
          let t = v(a) + v(b);
          if (t > 21 && (a === 1 || b === 1)) t -= 10;
          return t;
        };
        const p1 = draw(), p2 = draw(), d1 = draw(), d2 = draw();
        const pv = handVal(p1, p2);
        const dv = handVal(d1, d2);
        let payout = 0;
        let out;
        if (pv > 21) out = `bust (${pv})`;
        else if (dv > 21) {
          payout = amount * 2;
          out = `dealer bust (${dv}) — WIN!`;
        } else if (pv === 21 && dv !== 21) {
          payout = Math.floor(amount * 2.5);
          out = `BLACKJACK! (${pv} vs ${dv})`;
        } else if (pv > dv) {
          payout = amount * 2;
          out = `${pv} vs ${dv} — WIN`;
        } else if (pv === dv) {
          payout = amount;
          out = `push (${pv})`;
        } else out = `${pv} vs ${dv} — dealer wins`;
        e.bal += payout - amount;
        store.saveBalance();
        await i.reply(`🃏 you [${p1},${p2}]=${pv} · dealer [${d1},${d2}]=${dv}\n${out}${payout - amount !== 0 ? ` (${payout > amount ? '+' : ''}$${(payout - amount).toLocaleString()})` : ''}`);
      },
    },
    {
      name: 'highlow', description: 'Guess if the next card is higher or lower', ...eco,
      options: [
        { name: 'guess', type: 3, description: 'higher / lower', required: true, choices: [{ name: 'higher', value: 'higher' }, { name: 'lower', value: 'lower' }] },
        { name: 'amount', type: 4, description: 'bet', required: true },
      ],
      run: async (i) => {
        const e = store.getBalance(i.guildId, i.user.id);
        const amount = Math.min(e.bal, Math.max(1, i.options.getInteger('amount')));
        const c1 = 2 + rand(12);
        const c2 = 2 + rand(12);
        const guess = i.options.getString('guess');
        let payout = 0;
        let msg = `🂠 ${c1} → ${c2} — `;
        if (c1 === c2) {
          payout = amount;
          msg += 'push';
        } else if ((c2 > c1 && guess === 'higher') || (c2 < c1 && guess === 'lower')) {
          payout = amount * 2;
          msg += `**WIN** +$${amount.toLocaleString()}`;
        } else {
          msg += `**LOST** -$${amount.toLocaleString()}`;
        }
        e.bal += payout - amount;
        store.saveBalance();
        await i.reply(msg);
      },
    },
    {
      name: '8ball', description: 'Ask the magic 8-ball',
      options: [{ name: 'question', type: 3, description: 'your question', required: true }],
      run: (i) => i.reply(`🎱 ${i.options.getString('question')}\n→ **${pick(EIGHTBALL)}**`),
    },
    {
      name: 'rps', description: 'Rock paper scissors vs the bot',
      options: [{ name: 'choice', type: 3, description: 'your move', required: true, choices: [{ name: 'rock', value: 'r' }, { name: 'paper', value: 'p' }, { name: 'scissors', value: 's' }] }],
      run: async (i) => {
        const names = { r: 'rock ✊', p: 'paper ✋', s: 'scissors ✌️' };
        const me = i.options.getString('choice');
        const bot = pick(['r', 'p', 's']);
        const win = { r: 's', p: 'r', s: 'p' };
        const res = me === bot ? 'draw 🤝' : win[me] === bot ? 'you win 🎉' : 'I win 😎';
        await i.reply(`you: ${names[me]} · me: ${names[bot]}\n${res}`);
      },
    },
    {
      name: 'ship', description: 'Ship two users',
      options: [
        { name: 'user1', type: 6, description: 'first', required: true },
        { name: 'user2', type: 6, description: 'second', required: true },
      ],
      run: async (i) => {
        const pct = rand(101);
        const hearts = '❤️'.repeat(Math.ceil(pct / 20)) + '🖤'.repeat(5 - Math.ceil(pct / 20));
        await i.reply(`${i.options.getUser('user1')} x ${i.options.getUser('user2')}\n${hearts} **${pct}%**${pct > 85 ? ' — ship it!' : pct > 50 ? ' — promising' : ' — risky'}`);
      },
    },
    {
      name: 'rate', description: 'Rate something 0-100',
      options: [{ name: 'thing', type: 3, description: 'what to rate', required: true }],
      run: async (i) => i.reply(`📏 **${i.options.getString('thing').slice(0, 100)}** → ${rand(101)}/100`),
    },
    { name: 'joke', description: 'Random dev joke', run: async (i) => i.reply('😂 ' + pick(JOKES)) },
    {
      name: 'trivia', description: 'Quick trivia',
      run: async (i) => {
        const t = pick(TRIVIA);
        await i.reply(`🧠 ${t.q}\n||answer: ${t.a[0]}||`);
      },
    },
    {
      name: 'say', description: 'Make the bot say something',
      options: [{ name: 'text', type: 3, description: 'text', required: true }],
      run: async (i) => i.reply(i.options.getString('text').slice(0, 1900)),
    },
    {
      name: 'reverse', description: 'Reverse text',
      options: [{ name: 'text', type: 3, description: 'text', required: true }],
      run: async (i) => i.reply(i.options.getString('text').split('').reverse().join('').slice(0, 1900)),
    },
    { name: 'ping', description: 'Bot latency', run: async (i) => i.reply(`🏓 pong — ws ${Math.max(0, i.client.ws.ping)}ms`) },
    {
      name: 'serverinfo', description: 'Server stats', dm_permission: false,
      run: async (i) => {
        const g = i.guild;
        const em = new EmbedBuilder().setTitle(g.name).setColor(COLOR.info)
          .addFields(
            { name: 'members', value: String(g.memberCount), inline: true },
            { name: 'owner', value: `<@${g.ownerId}>`, inline: true },
            { name: 'created', value: `<t:${Math.floor(g.createdTimestamp / 1000)}:D>`, inline: true },
            { name: 'channels', value: String(g.channels.cache.size), inline: true },
            { name: 'roles', value: String(g.roles.cache.size), inline: true }
          );
        if (g.iconURL()) em.setThumbnail(g.iconURL());
        await i.reply({ embeds: [em] });
      },
    },
    {
      name: 'userinfo', description: 'User info',
      options: [{ name: 'user', type: 6, description: 'user (default you)', required: false }], dm_permission: false,
      run: async (i) => {
        const u = i.options.getUser('user') || i.user;
        await i.deferReply();
        const m = await i.guild.members.fetch(u.id).catch(() => null);
        const em = new EmbedBuilder().setTitle(u.tag).setColor(COLOR.info)
          .addFields(
            { name: 'id', value: u.id, inline: true },
            { name: 'joined', value: m ? `<t:${Math.floor(m.joinedTimestamp / 1000)}:R>` : '—', inline: true },
            { name: 'created', value: `<t:${Math.floor(u.createdTimestamp / 1000)}:R>`, inline: true },
            { name: 'roles', value: m ? String(m.roles.cache.size - 1) : '—', inline: true },
            { name: 'warnings', value: String(store.getWarnings(i.guildId, u.id).length), inline: true }
          );
        if (u.displayAvatarURL()) em.setThumbnail(u.displayAvatarURL());
        await i.editReply({ embeds: [em] });
      },
    },
    {
      name: 'avatar', description: 'Show a user avatar',
      options: [{ name: 'user', type: 6, description: 'user (default you)', required: false }],
      run: async (i) => {
        const u = i.options.getUser('user') || i.user;
        await i.reply(u.displayAvatarURL({ size: 512 }));
      },
    },
    {
      name: 'poll', description: 'Create a reaction poll',
      options: [
        { name: 'question', type: 3, description: 'question', required: true },
        { name: 'options', type: 3, description: 'comma-separated options (2-5, default yes/no)', required: false },
      ], dm_permission: false,
      run: async (i) => {
        const q = i.options.getString('question');
        const opts = (i.options.getString('options') || 'yes,no').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 5);
        if (opts.length < 2) return i.reply({ content: 'need at least 2 options', flags: MessageFlags.Ephemeral });
        await i.deferReply({ flags: MessageFlags.Ephemeral });
        const numbers = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'];
        const em = new EmbedBuilder().setTitle('📊 ' + q).setColor(COLOR.info).setDescription(opts.map((o, idx) => `${numbers[idx]} ${o}`).join('\n')).setFooter({ text: 'by ' + i.user.tag });
        const msg = await i.channel.send({ embeds: [em] });
        for (let idx = 0; idx < opts.length; idx++) await msg.react(numbers[idx]).catch(() => {});
        await i.editReply({ content: 'poll created 👆' });
      },
    },
    {
      name: 'remind', description: 'Set a reminder',
      options: [
        { name: 'duration', type: 3, description: 'e.g. 30s, 10m, 2h, 1d', required: true },
        { name: 'text', type: 3, description: 'what to remind', required: true },
      ],
      run: async (i) => {
        const ms = parseDurationSafe(i.options.getString('duration'));
        if (!ms) return i.reply({ content: 'duration like 30s / 10m / 2h / 1d', flags: MessageFlags.Ephemeral });
        if (ms > 30 * 86400000) return i.reply({ content: 'max 30d', flags: MessageFlags.Ephemeral });
        const text = i.options.getString('text');
        await i.reply(`⏰ reminding <@${i.user.id}> in ${i.options.getString('duration')}: ${text.slice(0, 150)}`);
        setTimeout(() => i.followUp({ content: `⏰ <@${i.user.id}> reminder: ${text.slice(0, 500)}` }).catch(() => {}), ms);
      },
    },
    {
      name: 'uptime', description: 'How long the bot has been up',
      run: async (i) => {
        const s = Math.floor(process.uptime());
        await i.reply(`⏱️ ${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h ${Math.floor((s % 3600) / 60)}m`);
      },
    },
    {
      name: 'stats', description: 'Bot engine + queue stats',
      run: async (i) => {
        const s = i.client.__leviathanCore.stats();
        const em = new EmbedBuilder().setTitle('📈 OMNI stats').setColor(COLOR.info)
          .addFields(
            { name: 'jobs (session)', value: String(s.total), inline: true },
            { name: 'running', value: String(s.active), inline: true },
            { name: 'heavy done/failed', value: `${s.heavy.done}/${s.heavy.failed}`, inline: true },
            { name: 'fast done/failed', value: `${s.fast.done}/${s.fast.failed}`, inline: true },
            { name: 'engines', value: s.engines.map((e) => e.id).join(', '), inline: false }
          );
        await i.reply({ embeds: [em] });
      },
    },
    {
      name: 'giveaway',
      description: 'Create a giveaway',
      options: [
        { name: 'duration', type: 3, description: 'Duration (e.g. 1h, 30m, 1d)', required: true },
        { name: 'prize', type: 3, description: 'Prize description', required: true },
        { name: 'winners', type: 4, description: 'Number of winners', required: false },
        { name: 'channel', type: 7, description: 'Channel to host giveaway', required: false },
      ],
    dm_permission: false,
    run: async (i) => {
      const durationMs = parseDurationSafe(i.options.getString('duration'));
      if (!durationMs) return i.reply({ content: 'duration like 1h / 30m / 1d', flags: MessageFlags.Ephemeral });
      if (durationMs > 7 * 86400000) return i.reply({ content: 'max 7 days', flags: MessageFlags.Ephemeral });
      const winners = Math.max(1, Math.min(20, i.options.getInteger('winners') || 1));
      const prize = i.options.getString('prize').slice(0, 100);
      const channel = i.options.getChannel('channel') || i.channel;

      const em = new EmbedBuilder()
        .setTitle('🎉 GIVEAWAY')
        .setColor(COLOR.gold)
        .setDescription(`**Prize:** ${prize}\n**Winners:** ${winners}\n**Ends:** <t:${Math.floor((Date.now() + durationMs) / 1000)}:R> (<t:${Math.floor((Date.now() + durationMs) / 1000)}:f>)\n**Hosted by:** ${i.user}\n\nReact with 🎉 to enter!`)
        .setFooter({ text: `Giveaway ID: ${i.id}` })
        .setTimestamp(Date.now() + durationMs);

      await i.reply({ embeds: [em], fetchReply: true }).then(async (msg) => {
        await msg.react('🎉');

        const gid = `giveaway:${i.guildId}:${msg.id}`;
        const data = {
          guildId: i.guildId,
          channelId: channel.id,
          messageId: msg.id,
          prize,
          winners,
          endsAt: Date.now() + durationMs,
          ended: false,
          participants: [],
        };
        store.setGiveaway(gid, data);

        setTimeout(async () => {
          const gw = store.getGiveaway(gid);
          if (!gw || gw.ended) return;
          gw.ended = true;
          store.saveGiveaway(gid);

          const channel = i.client.channels.cache.get(gw.channelId);
          if (!channel) return;
          const msg = await channel.messages.fetch(gw.messageId).catch(() => null);
          if (!msg) return;

          const participants = gw.participants || [];
          if (participants.length === 0) {
            const em = new EmbedBuilder().setTitle('🎉 Giveaway Ended').setColor(COLOR.bad)
              .setDescription(`**Prize:** ${gw.prize}\n**No participants** — no winner`);
            return msg.edit({ embeds: [em], components: [] });
          }

          const shuffled = [...participants].sort(() => Math.random() - 0.5);
          const winners = shuffled.slice(0, gw.winners);
          const winnerMentions = winners.map(id => `<@${id}>`).join(', ');

          const em = new EmbedBuilder()
            .setTitle('🎉 GIVEAWAY ENDED')
            .setColor(COLOR.ok)
            .setDescription(`**Prize:** ${gw.prize}\n**Winner(s):** ${winnerMentions}\n\nCongratulations!`)
            .setFooter({ text: `Giveaway ID: ${gid}` });

          await msg.edit({ embeds: [em], components: [] }).catch(() => {});
          await channel.send(`🎉 Congratulations ${winnerMentions}! You won **${gw.prize}**!`).catch(() => {});
        }, durationMs);
      });
    },
  },
  {
    name: 'clear',
    description: 'Clear messages (improved: supports user filter, before/after, bot-only)',
    options: [
      { name: 'amount', type: 4, description: 'Number of messages to delete (1-100)', required: true },
      { name: 'user', type: 6, description: 'Only delete messages from this user', required: false },
      { name: 'bot', type: 5, description: 'Only delete bot messages', required: false },
      { name: 'before', type: 3, description: 'Delete messages before this message ID', required: false },
      { name: 'after', type: 3, description: 'Delete messages after this message ID', required: false },
      { name: 'contains', type: 3, description: 'Only delete messages containing this text', required: false },
    ],
    dm_permission: false,
    run: async (i) => {
      const amount = Math.max(1, Math.min(100, i.options.getInteger('amount')));
      const user = i.options.getUser('user');
      const botOnly = i.options.getBoolean('bot');
      const beforeId = i.options.getString('before');
      const afterId = i.options.getString('after');
      const contains = i.options.getString('contains');

      if (!i.member.permissions.has('ManageMessages')) {
        return i.reply({ content: 'need Manage Messages permission', flags: MessageFlags.Ephemeral });
      }
      if (!i.guild.members.me.permissions.has('ManageMessages')) {
        return i.reply({ content: 'I need Manage Messages permission', flags: MessageFlags.Ephemeral });
      }

      await i.deferReply({ flags: MessageFlags.Ephemeral });

      let fetched;
      try {
        const options = { limit: 100 };
        if (beforeId) options.before = beforeId;
        if (afterId) options.after = afterId;
        fetched = await i.channel.messages.fetch(options);
      } catch (e) {
        return i.editReply({ content: 'failed to fetch messages', flags: MessageFlags.Ephemeral });
      }

      let messages = [...fetched.values()];
      if (user) messages = messages.filter(m => m.author.id === user.id);
      if (botOnly) messages = messages.filter(m => m.author.bot);
      if (contains) messages = messages.filter(m => m.content.includes(contains));
      messages = messages.slice(0, amount);

      if (messages.length === 0) {
        return i.editReply({ content: 'no messages matched', flags: MessageFlags.Ephemeral });
      }

      try {
        if (messages.length === 1) {
          await messages[0].delete();
        } else {
          await i.channel.bulkDelete(messages, true);
        }
      } catch (e) {
        return i.editReply({ content: 'failed to delete (messages may be >14 days old)', flags: MessageFlags.Ephemeral });
      }

      const details = [];
      if (user) details.push(`from <@${user.id}>`);
      if (botOnly) details.push('bot only');
      if (contains) details.push(`containing "${contains}"`);

      await i.editReply({ content: `🗑️ deleted ${messages.length} message${messages.length > 1 ? 's' : ''} ${details.join(' ')}` });
    }
  },
  ]
  return RAW.map((c) => ui.withEmoji(c, 'fun'));
}

function parseDurationSafe(str) {
  const m = /^(\d+)(s|m|h|d)$/i.exec(String(str || '').trim());
  if (!m) return 0;
  const mult = { s: 1000, m: 60000, h: 3600000, d: 86400000 }[m[2].toLowerCase()];
  return parseInt(m[1], 10) * mult;
}

module.exports = { defineCommands };
