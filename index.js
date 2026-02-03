require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { Client, Collection, GatewayIntentBits } = require("discord.js");

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

client.commands = new Collection();

// Load all command files
const commandsPath = path.join(__dirname, "commands");
const commandFiles = fs.readdirSync(commandsPath).filter(f => f.endsWith(".js"));

for (const file of commandFiles) {
  const commands = require(`./commands/${file}`);

  // Support multiple commands exported from one file
  for (const command of commands) {
    client.commands.set(command.data.name, command);
  }
}

client.once("ready", async () => {
  console.log(`Bot online as ${client.user.tag}`);

  // Register GLOBAL slash commands
  await client.application.commands.set(
    client.commands.map(cmd => cmd.data)
  );

  console.log("Slash commands registered");
});

client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;

  const command = client.commands.get(interaction.commandName);
  if (!command) return;

  try {
    await command.execute(interaction);
  } catch (err) {
    console.error(err);
    await interaction.reply({ content: "❌ Error running command.", ephemeral: true });
  }
});

client.login(process.env.DISCORD_TOKEN);
