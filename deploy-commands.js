require('dotenv').config();
const { REST } = require('@discordjs/rest');
const { Routes } = require('discord-api-types/v10');

const commands = [
  {
    name: 'ping',
    description: 'Zwraca Pong i latency',
  },
  {
    name: 'badge-create',
    description: 'Tworzy nowy PIN (hasło) i wysyła je prywatnie',
    options: [
      {
        name: 'czlonek',
        description: 'Członek serwera, któremu nadać PIN',
        type: 6,
        required: true,
      },
    ],
  },
  {
    name: 'badge-resend',
    description: 'Ponownie wysyła prywatnie PIN użytkownika',
    options: [
      {
        name: 'czlonek',
        description: 'Członek serwera, któremu ponownie wysłać PIN',
        type: 6,
        required: true,
      },
    ],
  },
  {
    name: 'badge-remove',
    description: 'Usuwa przypisany PIN danego użytkownika',
    options: [
      {
        name: 'czlonek',
        description: 'Członek serwera, któremu usunąć PIN',
        type: 6,
        required: true,
      },
    ],
  },
  {
    name: 'badge-list',
    description: 'Pokazuje listę wszystkich aktywnych PIN-ów (dla administracji)',
  },
  {
    name: 'verify-badge',
    description: 'Sprawdza, czy podany PIN jest prawdziwy i komu należy',
    options: [
      {
        name: 'pin',
        description: 'PIN do sprawdzenia',
        type: 3, // STRING zamiast INTEGER
        required: true,
      },
    ],
  },
];

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
  try {
    console.log('Rejestruję komendy...');
    await rest.put(
      Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
      { body: commands }
    );
    console.log('✅ Komendy zarejestrowane!');
  } catch (err) {
    console.error(err);
  }
})();

