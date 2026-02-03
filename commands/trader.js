const { SlashCommandBuilder } = require("discord.js");
const fs = require("fs");
const path = require("path");

const DATA_FILE = path.join(__dirname, "../data/stats.json");

function loadData() {
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Always ensure full schema (fixes null / undefined forever)
function ensureUser(data, userId) {
  if (!data[userId]) data[userId] = {};

  data[userId].eval_total ??= 0;
  data[userId].eval_active ??= 0;
  data[userId].eval_breached ??= 0;

  data[userId].funded_total ??= 0;
  data[userId].funded_active ??= 0;
  data[userId].funded_breached ??= 0;
}

/* =======================
   /add-eval
======================= */
const addEval = {
  data: new SlashCommandBuilder()
    .setName("add-eval")
    .setDescription("Add evaluation accounts")
    .addIntegerOption(opt =>
      opt.setName("number").setDescription("How many").setRequired(true)
    ),

  async execute(interaction) {
    const data = loadData();
    const userId = interaction.user.id;
    const amount = interaction.options.getInteger("number");

    ensureUser(data, userId);
    data[userId].eval_total += amount;
    data[userId].eval_active += amount;

    saveData(data);

    return interaction.reply(
      `✅ Added **${amount}** eval account(s).\nActive evals: **${data[userId].eval_active}**`
    );
  }
};

/* =======================
   /add-funded
======================= */
const addFunded = {
  data: new SlashCommandBuilder()
    .setName("add-funded")
    .setDescription("Move eval accounts to funded")
    .addIntegerOption(opt =>
      opt.setName("number").setDescription("How many").setRequired(true)
    ),

  async execute(interaction) {
    const data = loadData();
    const userId = interaction.user.id;
    const amount = interaction.options.getInteger("number");

    ensureUser(data, userId);

    if (data[userId].eval_active < amount) {
      return interaction.reply("❌ Not enough active eval accounts.");
    }

    data[userId].eval_active -= amount;
    data[userId].funded_total += amount;
    data[userId].funded_active += amount;

    saveData(data);

    return interaction.reply(`🎉 **${amount}** account(s) moved to funded.`);
  }
};

/* =======================
   /breach
======================= */
const breach = {
  data: new SlashCommandBuilder()
    .setName("breach")
    .setDescription("Mark accounts as breached")
    .addStringOption(opt =>
      opt
        .setName("type")
        .setDescription("Account type")
        .setRequired(true)
        .addChoices(
          { name: "eval", value: "eval" },
          { name: "funded", value: "funded" }
        )
    )
    .addIntegerOption(opt =>
      opt.setName("number").setDescription("How many").setRequired(true)
    ),

  async execute(interaction) {
    const data = loadData();
    const userId = interaction.user.id;
    const type = interaction.options.getString("type");
    const amount = interaction.options.getInteger("number");

    ensureUser(data, userId);

    if (type === "eval") {
      if (data[userId].eval_active < amount) {
        return interaction.reply("❌ Not enough active eval accounts.");
      }
      data[userId].eval_active -= amount;
      data[userId].eval_breached += amount;
    }

    if (type === "funded") {
      if (data[userId].funded_active < amount) {
        return interaction.reply("❌ Not enough active funded accounts.");
      }
      data[userId].funded_active -= amount;
      data[userId].funded_breached += amount;
    }

    saveData(data);

    return interaction.reply(`⚠️ **${amount} ${type}** account(s) breached.`);
  }
};

/* =======================
   /stats
======================= */
const stats = {
  data: new SlashCommandBuilder()
    .setName("stats")
    .setDescription("View trader stats")
    .addUserOption(opt =>
      opt.setName("user").setDescription("User to view").setRequired(false)
    ),

  async execute(interaction) {
    const data = loadData();
    const target = interaction.options.getUser("user") || interaction.user;
    const userId = target.id;

    if (!data[userId]) {
      return interaction.reply(`📊 No data for **${target.username}**.`);
    }

    ensureUser(data, userId);
    const u = data[userId];

    return interaction.reply(
      `📊 **${target.username}'s Trader Stats**\n\n` +
      `**Evaluations**\n` +
      `• Total: **${u.eval_total}**\n` +
      `• Active: **${u.eval_active}**\n` +
      `• Breached: **${u.eval_breached}**\n\n` +
      `**Funded**\n` +
      `• Total: **${u.funded_total}**\n` +
      `• Active: **${u.funded_active}**\n` +
      `• Breached: **${u.funded_breached}**`
    );
  }
};

/* =======================
   /reset
======================= */
const reset = {
  data: new SlashCommandBuilder()
    .setName("reset")
    .setDescription("Reset ALL your trader stats"),

  async execute(interaction) {
    const data = loadData();
    const userId = interaction.user.id;

    data[userId] = {
      eval_total: 0,
      eval_active: 0,
      eval_breached: 0,
      funded_total: 0,
      funded_active: 0,
      funded_breached: 0
    };

    saveData(data);

    return interaction.reply("♻️ Your trader stats have been reset.");
  }
};

module.exports = [
  addEval,
  addFunded,
  breach,
  stats,
  reset
];
