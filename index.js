import { Client, GatewayIntentBits, REST, Routes } from "discord.js";
import pkg from "pg";
import dotenv from "dotenv";

dotenv.config();
const { Pool } = pkg;

// Connect to Neon
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// Discord client
const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

// Register the /balance command
async function registerCommands() {
  const commands = [
    {
      name: "balance",
      description: "Check your Republic Credit balance"
    }
  ];

  const rest = new REST({ version: "10" }).setToken(process.env.TOKEN);

  await rest.put(
    Routes.applicationCommands(process.env.CLIENT_ID),
    { body: commands }
  );

  console.log("Slash commands registered.");
}

// Handle /balance
client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== "balance") return;

  const userId = interaction.user.id;

  try {
    // Create account if not exists
    await pool.query(
      `INSERT INTO credits (user_id, balance)
       VALUES ($1, 0)
       ON CONFLICT (user_id) DO NOTHING`,
      [userId]
    );

    // Fetch balance
    const result = await pool.query(
      `SELECT balance FROM credits WHERE user_id = $1`,
      [userId]
    );

    const balance = result.rows[0].balance;

    await interaction.reply({
      content: `Your balance is **${balance} credits**.`,
      ephemeral: true
    });

  } catch (err) {
    console.error(err);
    await interaction.reply({
      content: "Error checking balance.",
      ephemeral: true
    });
  }
});

// Start bot
client.once("ready", () => {
  console.log(`Logged in as ${client.user.tag}`);
});

registerCommands().then(() => {
  client.login(process.env.TOKEN);
});
