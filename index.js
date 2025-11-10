require('dotenv').config();
const { Client, GatewayIntentBits } = require('discord.js');
const fs = require('fs');
const path = require('path');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.DirectMessages,
  ],
  partials: ['CHANNEL'],
});

const badgeFile = path.join(__dirname, 'badges.json');

// --- Funkcje pomocnicze ---
function loadBadges() {
  if (!fs.existsSync(badgeFile)) fs.writeFileSync(badgeFile, '{}');
  return JSON.parse(fs.readFileSync(badgeFile, 'utf8'));
}

function saveBadges(badges) {
  fs.writeFileSync(badgeFile, JSON.stringify(badges, null, 2));
}

function generatePIN(length = 6) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let pin = '';
  for (let i = 0; i < length; i++) {
    pin += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pin;
}

client.once('ready', () => {
  console.log(`✅ Zalogowano jako ${client.user.tag}`);
});

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isCommand()) return;
  const { commandName } = interaction;

  // ---------------------- /ping ----------------------
  if (commandName === 'ping') {
    const sent = await interaction.reply({ content: 'Pinging...', fetchReply: true });
    const latency = sent.createdTimestamp - interaction.createdTimestamp;
    await interaction.editReply(`Pong! Latency: ${latency}ms`);
  }

  // ---------------------- /badge-create ----------------------
  if (commandName === 'badge-create') {
    const allowedRole = process.env.ROLE_1_ID;
    if (!interaction.member.roles.cache.has(allowedRole)) {
      return interaction.reply({ content: '❌ Brak uprawnień!', ephemeral: true });
    }

    const member = interaction.options.getMember('czlonek');
    if (!member) return interaction.reply({ content: '❌ Nie znaleziono użytkownika.', ephemeral: true });

    const badges = loadBadges();

    // generowanie unikalnego PIN-u
    let pin;
    do {
      pin = generatePIN();
    } while (badges[pin]); // upewnij się, że nie ma duplikatu

    badges[pin] = member.id;
    saveBadges(badges);

    try {
      await member.send(`🔑 Twój prywatny PIN to **${pin}**.\n⚠️ Zachowaj go w tajemnicy i nie udostępniaj nikomu!`);
    } catch {
      console.warn(`Nie udało się wysłać DM do ${member.user.tag}.`);
    }

    await interaction.reply({
      content: `✅ PIN został wygenerowany i wysłany prywatnie do użytkownika ${member}.`,
    });
  }

  // ---------------------- /badge-resend ----------------------
  if (commandName === 'badge-resend') {
    const allowedRole = process.env.ROLE_1_ID;
    if (!interaction.member.roles.cache.has(allowedRole)) {
      return interaction.reply({ content: '❌ Brak uprawnień!', ephemeral: true });
    }

    const member = interaction.options.getMember('czlonek');
    const badges = loadBadges();
    const entry = Object.entries(badges).find(([pin, id]) => id === member.id);

    if (!entry) {
      return interaction.reply({ content: '❌ Ten użytkownik nie ma przypisanego PIN-u.', ephemeral: true });
    }

    const [pin] = entry;
    try {
      await member.send(`🔁 Twój PIN to **${pin}**.\n⚠️ Zachowaj go w tajemnicy!`);
      await interaction.reply({ content: `✅ PIN został ponownie wysłany prywatnie do ${member}.` });
    } catch {
      await interaction.reply({ content: '⚠️ Nie udało się wysłać wiadomości prywatnej.', ephemeral: true });
    }
  }

  // ---------------------- /badge-remove ----------------------
  if (commandName === 'badge-remove') {
    const allowedRole = process.env.ROLE_1_ID;
    if (!interaction.member.roles.cache.has(allowedRole)) {
      return interaction.reply({ content: '❌ Brak uprawnień!', ephemeral: true });
    }

    const member = interaction.options.getMember('czlonek');
    const badges = loadBadges();
    const entry = Object.entries(badges).find(([pin, id]) => id === member.id);

    if (!entry) {
      return interaction.reply({ content: '❌ Ten użytkownik nie ma przypisanego PIN-u.', ephemeral: true });
    }

    const [pin] = entry;
    delete badges[pin];
    saveBadges(badges);

    await interaction.reply({ content: `🗑️ PIN **${pin}** użytkownika ${member} został usunięty.` });

    try {
      await member.send(`❌ Twój PIN **${pin}** został cofnięty przez administrację.`);
    } catch {
      console.warn(`Nie udało się wysłać DM do ${member.user.tag} o cofnięciu PIN-u.`);
    }
  }

  // ---------------------- /badge-list ----------------------
  if (commandName === 'badge-list') {
    const allowedRole = process.env.ROLE_1_ID;
    if (!interaction.member.roles.cache.has(allowedRole)) {
      return interaction.reply({ content: '❌ Brak uprawnień!', ephemeral: true });
    }

    const badges = loadBadges();
    const entries = Object.entries(badges);

    if (entries.length === 0) return interaction.reply({ content: '📭 Brak zapisanych PIN-ów.', ephemeral: true });

    let output = '';
    const limited = entries.slice(0, 20);

    for (const [pin, userId] of limited) {
      try {
        const user = await interaction.guild.members.fetch(userId);
        output += `🔑 **${pin}** – ${user.user.tag}\n`;
      } catch {
        output += `🔑 **${pin}** – (nie znaleziono użytkownika)\n`;
      }
    }

    if (entries.length > 20) output += '\n… (pokazano tylko pierwsze 20 wpisów)';
    await interaction.reply({ content: output, ephemeral: true });
  }

  // ---------------------- /verify-badge ----------------------
  if (commandName === 'verify-badge') {
    const pin = interaction.options.getString('pin');

    const allowedRoles = [process.env.ROLE_1_ID, process.env.ROLE_2_ID, process.env.ROLE_3_ID];
    const hasRole = interaction.member.roles.cache.some(role => allowedRoles.includes(role.id));
    if (!hasRole) {
      return interaction.reply({ content: '❌ Brak uprawnień do użycia tej komendy.', ephemeral: true });
    }

    const badges = loadBadges();
    const normalized = pin.toUpperCase();

    if (badges[normalized]) {
      try {
        const user = await interaction.guild.members.fetch(badges[normalized]);
        return interaction.reply(`✅ PIN **${normalized}** jest prawidłowy!\nUżytkownik: ${user.user.tag}`);
      } catch {
        return interaction.reply('❌ PIN istnieje, ale użytkownik nie jest już na serwerze.');
      }
    } else {
      return interaction.reply('❌ Fałszywy PIN!');
    }
  }
});

client.login(process.env.DISCORD_TOKEN);


