require("dotenv").config({ quiet: true });

const {
  REST,
  Routes,
  SlashCommandBuilder,
  ChannelType,
} = require("discord.js");

const commands = [
  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Check if the CTHC bot is online."),

  new SlashCommandBuilder()
    .setName("server")
    .setDescription("Show the CloseToHermitCraft server information."),

  new SlashCommandBuilder()
    .setName("status")
    .setDescription("Check whether the Minecraft server is online."),

  new SlashCommandBuilder()
    .setName("faq")
    .setDescription("Show helpful CTHC FAQ information.")
    .addStringOption((option) =>
      option
        .setName("topic")
        .setDescription("Choose a FAQ topic.")
        .setRequired(false)
        .addChoices(
          { name: "All", value: "all" },
          { name: "Apply", value: "apply" },
          { name: "Server", value: "server" },
          { name: "Rules", value: "rules" },
          { name: "Shopping District", value: "shops" },
          { name: "Voice Chat", value: "voice" },
          { name: "BlueMap", value: "bluemap" },
          { name: "Donations", value: "donations" },
        ),
    ),

  new SlashCommandBuilder()
    .setName("rules")
    .setDescription("Post the CloseToHermitCraft rules and info embed."),

  new SlashCommandBuilder()
    .setName("applypanel")
    .setDescription("Post the CloseToHermitCraft application ticket panel.")
    .addChannelOption((option) =>
      option
        .setName("channel")
        .setDescription("Where should the application panel be posted?")
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        .setRequired(false),
    ),

  new SlashCommandBuilder()
    .setName("ticket")
    .setDescription("Application ticket tools.")
    .addSubcommand((subcommand) =>
      subcommand
        .setName("close")
        .setDescription("Close the current application ticket."),
    ),

  new SlashCommandBuilder()
    .setName("say")
    .setDescription("Make the bot send a normal message.")
    .addStringOption((option) =>
      option
        .setName("message")
        .setDescription("The message the bot should send.")
        .setRequired(true),
    )
    .addChannelOption((option) =>
      option
        .setName("channel")
        .setDescription("Where should the bot send it?")
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        .setRequired(false),
    ),

  new SlashCommandBuilder()
    .setName("embed")
    .setDescription("Create a custom CTHC embed announcement.")
    .addStringOption((option) =>
      option.setName("title").setDescription("Embed title.").setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("description")
        .setDescription("Main embed text.")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("color")
        .setDescription("Hex color, example: #55ff55")
        .setRequired(false),
    )
    .addChannelOption((option) =>
      option
        .setName("channel")
        .setDescription("Where should the embed be sent?")
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        .setRequired(false),
    )
    .addStringOption((option) =>
      option
        .setName("image")
        .setDescription("Optional image URL for the embed.")
        .setRequired(false),
    )
    .addStringOption((option) =>
      option
        .setName("footer")
        .setDescription("Optional footer text.")
        .setRequired(false),
    ),

  new SlashCommandBuilder()
    .setName("shop")
    .setDescription("Shopping District shop registry.")
    .addSubcommand((subcommand) =>
      subcommand
        .setName("add")
        .setDescription("Register an item or block your shop sells.")
        .addStringOption((option) =>
          option
            .setName("item")
            .setDescription(
              "Item/block name, example: oak logs or minecraft:stone",
            )
            .setRequired(true),
        )
        .addStringOption((option) =>
          option
            .setName("price")
            .setDescription("Price, example: 1 diamond per stack")
            .setRequired(true),
        )
        .addIntegerOption((option) =>
          option
            .setName("x")
            .setDescription("Shop X coordinate")
            .setRequired(true),
        )
        .addIntegerOption((option) =>
          option
            .setName("y")
            .setDescription("Shop Y coordinate")
            .setRequired(true),
        )
        .addIntegerOption((option) =>
          option
            .setName("z")
            .setDescription("Shop Z coordinate")
            .setRequired(true),
        )
        .addStringOption((option) =>
          option
            .setName("shop_name")
            .setDescription("Name of your shop")
            .setRequired(false),
        )
        .addStringOption((option) =>
          option
            .setName("category")
            .setDescription("Shop category")
            .setRequired(false)
            .addChoices(
              { name: "Blocks", value: "Blocks" },
              { name: "Redstone", value: "Redstone" },
              { name: "Food", value: "Food" },
              { name: "Tools", value: "Tools" },
              { name: "Enchants", value: "Enchants" },
              { name: "Mob Drops", value: "Mob Drops" },
              { name: "Nether", value: "Nether" },
              { name: "End", value: "End" },
              { name: "Services", value: "Services" },
              { name: "Other", value: "Other" },
            ),
        )
        .addStringOption((option) =>
          option
            .setName("dimension")
            .setDescription("Which dimension is the shop in?")
            .setRequired(false)
            .addChoices(
              { name: "Overworld", value: "Overworld" },
              { name: "Nether", value: "Nether" },
              { name: "End", value: "End" },
            ),
        )
        .addStringOption((option) =>
          option
            .setName("stock")
            .setDescription("Stock info, example: Full double chest")
            .setRequired(false),
        )
        .addStringOption((option) =>
          option
            .setName("notes")
            .setDescription("Extra notes, example: second floor")
            .setRequired(false),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("find")
        .setDescription("Find who sells an item/block.")
        .addStringOption((option) =>
          option
            .setName("item")
            .setDescription("What are you looking for?")
            .setRequired(true),
        )
        .addStringOption((option) =>
          option
            .setName("category")
            .setDescription("Optional category filter")
            .setRequired(false)
            .addChoices(
              { name: "Blocks", value: "Blocks" },
              { name: "Redstone", value: "Redstone" },
              { name: "Food", value: "Food" },
              { name: "Tools", value: "Tools" },
              { name: "Enchants", value: "Enchants" },
              { name: "Mob Drops", value: "Mob Drops" },
              { name: "Nether", value: "Nether" },
              { name: "End", value: "End" },
              { name: "Services", value: "Services" },
              { name: "Other", value: "Other" },
            ),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("list")
        .setDescription("Show recent Shopping District listings.")
        .addStringOption((option) =>
          option
            .setName("category")
            .setDescription("Optional category filter")
            .setRequired(false)
            .addChoices(
              { name: "Blocks", value: "Blocks" },
              { name: "Redstone", value: "Redstone" },
              { name: "Food", value: "Food" },
              { name: "Tools", value: "Tools" },
              { name: "Enchants", value: "Enchants" },
              { name: "Mob Drops", value: "Mob Drops" },
              { name: "Nether", value: "Nether" },
              { name: "End", value: "End" },
              { name: "Services", value: "Services" },
              { name: "Other", value: "Other" },
            ),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("categories")
        .setDescription("Show shop categories and listing counts."),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("random")
        .setDescription("Show a random shop listing."),
    )
    .addSubcommand((subcommand) =>
      subcommand.setName("mine").setDescription("Show your own shop listings."),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("owner")
        .setDescription("Show listings by a specific player.")
        .addUserOption((option) =>
          option.setName("user").setDescription("Shop owner").setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("info")
        .setDescription("Show one listing by ID.")
        .addStringOption((option) =>
          option.setName("id").setDescription("Listing ID").setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("edit")
        .setDescription("Edit one of your shop listings.")
        .addStringOption((option) =>
          option.setName("id").setDescription("Listing ID").setRequired(true),
        )
        .addStringOption((option) =>
          option
            .setName("item")
            .setDescription("New item/block name")
            .setRequired(false),
        )
        .addStringOption((option) =>
          option
            .setName("price")
            .setDescription("New price")
            .setRequired(false),
        )
        .addIntegerOption((option) =>
          option
            .setName("x")
            .setDescription("New X coordinate")
            .setRequired(false),
        )
        .addIntegerOption((option) =>
          option
            .setName("y")
            .setDescription("New Y coordinate")
            .setRequired(false),
        )
        .addIntegerOption((option) =>
          option
            .setName("z")
            .setDescription("New Z coordinate")
            .setRequired(false),
        )
        .addStringOption((option) =>
          option
            .setName("shop_name")
            .setDescription("New shop name")
            .setRequired(false),
        )
        .addStringOption((option) =>
          option
            .setName("category")
            .setDescription("New category")
            .setRequired(false)
            .addChoices(
              { name: "Blocks", value: "Blocks" },
              { name: "Redstone", value: "Redstone" },
              { name: "Food", value: "Food" },
              { name: "Tools", value: "Tools" },
              { name: "Enchants", value: "Enchants" },
              { name: "Mob Drops", value: "Mob Drops" },
              { name: "Nether", value: "Nether" },
              { name: "End", value: "End" },
              { name: "Services", value: "Services" },
              { name: "Other", value: "Other" },
            ),
        )
        .addStringOption((option) =>
          option
            .setName("dimension")
            .setDescription("New dimension")
            .setRequired(false)
            .addChoices(
              { name: "Overworld", value: "Overworld" },
              { name: "Nether", value: "Nether" },
              { name: "End", value: "End" },
            ),
        )
        .addStringOption((option) =>
          option
            .setName("stock")
            .setDescription("New stock info")
            .setRequired(false),
        )
        .addStringOption((option) =>
          option
            .setName("notes")
            .setDescription("New notes")
            .setRequired(false),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("restock")
        .setDescription("Mark one of your shop listings as stocked.")
        .addStringOption((option) =>
          option.setName("id").setDescription("Listing ID").setRequired(true),
        )
        .addStringOption((option) =>
          option
            .setName("stock")
            .setDescription("Stock info, example: 3 stacks left")
            .setRequired(false),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("soldout")
        .setDescription("Mark one of your shop listings as sold out.")
        .addStringOption((option) =>
          option.setName("id").setDescription("Listing ID").setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("remove")
        .setDescription("Remove one of your shop listings.")
        .addStringOption((option) =>
          option.setName("id").setDescription("Listing ID").setRequired(true),
        ),
    ),

  new SlashCommandBuilder()
    .setName("profile")
    .setDescription("Create and view CTHC player profiles.")
    .addSubcommand((subcommand) =>
      subcommand
        .setName("set")
        .setDescription("Create or update your CTHC profile.")
        .addStringOption((option) =>
          option
            .setName("ign")
            .setDescription("Your Minecraft IGN")
            .setRequired(false),
        )
        .addStringOption((option) =>
          option
            .setName("playstyle")
            .setDescription("Your main playstyle")
            .setRequired(false)
            .addChoices(
              { name: "Builder", value: "Builder" },
              { name: "Redstoner", value: "Redstoner" },
              { name: "Explorer", value: "Explorer" },
              { name: "Farmer", value: "Farmer" },
              { name: "Shopkeeper", value: "Shopkeeper" },
              { name: "Jack-of-all-trades", value: "Jack-of-all-trades" },
              { name: "Other", value: "Other" },
            ),
        )
        .addStringOption((option) =>
          option
            .setName("shop")
            .setDescription("Your main shop name")
            .setRequired(false),
        )
        .addStringOption((option) =>
          option
            .setName("base")
            .setDescription(
              "Base coords or area, example: x:120 z:-300 or hidden",
            )
            .setRequired(false),
        )
        .addStringOption((option) =>
          option
            .setName("favorite_block")
            .setDescription("Your favorite Minecraft block/item")
            .setRequired(false),
        )
        .addStringOption((option) =>
          option
            .setName("timezone")
            .setDescription("Your timezone, example: CET, GMT, EST")
            .setRequired(false),
        )
        .addStringOption((option) =>
          option
            .setName("about")
            .setDescription("Short bio about you on CTHC")
            .setRequired(false),
        )
        .addStringOption((option) =>
          option
            .setName("base_public")
            .setDescription("Should your base field be shown publicly?")
            .setRequired(false)
            .addChoices(
              { name: "Yes", value: "yes" },
              { name: "No", value: "no" },
            ),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("view")
        .setDescription("View a CTHC player profile.")
        .addUserOption((option) =>
          option
            .setName("user")
            .setDescription("Whose profile do you want to view?")
            .setRequired(false),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand.setName("mine").setDescription("View your own CTHC profile."),
    )
    .addSubcommand((subcommand) =>
      subcommand.setName("reset").setDescription("Delete your CTHC profile."),
    ),

  new SlashCommandBuilder()
    .setName("report")
    .setDescription(
      "Report griefing, stealing, cheating, or other issues to staff.",
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("create")
        .setDescription("Create a private report for staff.")
        .addStringOption((option) =>
          option
            .setName("player")
            .setDescription(
              "Minecraft IGN or Discord name of the player being reported",
            )
            .setRequired(true),
        )
        .addStringOption((option) =>
          option
            .setName("reason")
            .setDescription("What happened?")
            .setRequired(true),
        )
        .addStringOption((option) =>
          option
            .setName("type")
            .setDescription("What kind of report is this?")
            .setRequired(false)
            .addChoices(
              { name: "Griefing", value: "Griefing" },
              { name: "Stealing", value: "Stealing" },
              { name: "Cheating", value: "Cheating" },
              { name: "Toxicity", value: "Toxicity" },
              { name: "Shop Issue", value: "Shop Issue" },
              { name: "Other", value: "Other" },
            ),
        )
        .addStringOption((option) =>
          option
            .setName("proof")
            .setDescription(
              "Optional proof link, screenshot link, or video link",
            )
            .setRequired(false),
        )
        .addStringOption((option) =>
          option
            .setName("coords")
            .setDescription("Optional coords/location where it happened")
            .setRequired(false),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand.setName("mine").setDescription("View your own reports."),
    )
    .addSubcommand((subcommand) =>
      subcommand.setName("list").setDescription("Staff: list open reports."),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("info")
        .setDescription("Staff: view a report by ID.")
        .addStringOption((option) =>
          option.setName("id").setDescription("Report ID").setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("close")
        .setDescription("Staff: close a report.")
        .addStringOption((option) =>
          option.setName("id").setDescription("Report ID").setRequired(true),
        )
        .addStringOption((option) =>
          option
            .setName("resolution")
            .setDescription("How was this report resolved?")
            .setRequired(false),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("reopen")
        .setDescription("Staff: reopen a report.")
        .addStringOption((option) =>
          option.setName("id").setDescription("Report ID").setRequired(true),
        ),
    ),

  new SlashCommandBuilder()
    .setName("staff")
    .setDescription("Easy staff utility commands.")
    .addSubcommand((subcommand) =>
      subcommand
        .setName("clear")
        .setDescription("Delete recent messages from this channel.")
        .addIntegerOption((option) =>
          option
            .setName("amount")
            .setDescription("1-100 messages")
            .setMinValue(1)
            .setMaxValue(100)
            .setRequired(true),
        )
        .addUserOption((option) =>
          option
            .setName("user")
            .setDescription("Only clear messages from this user")
            .setRequired(false),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("lock")
        .setDescription("Lock the current channel for regular members.")
        .addStringOption((option) =>
          option
            .setName("reason")
            .setDescription("Reason for locking")
            .setRequired(false),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("unlock")
        .setDescription("Unlock the current channel for regular members."),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("slowmode")
        .setDescription("Set slowmode in the current channel.")
        .addIntegerOption((option) =>
          option
            .setName("seconds")
            .setDescription("0 to disable, max 21600")
            .setMinValue(0)
            .setMaxValue(21600)
            .setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("warn")
        .setDescription("Warn a member and save it.")
        .addUserOption((option) =>
          option
            .setName("user")
            .setDescription("User to warn")
            .setRequired(true),
        )
        .addStringOption((option) =>
          option.setName("reason").setDescription("Reason").setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("warnings")
        .setDescription("View warnings for a member.")
        .addUserOption((option) =>
          option
            .setName("user")
            .setDescription("User to check")
            .setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("unwarn")
        .setDescription("Remove a warning by ID.")
        .addStringOption((option) =>
          option.setName("id").setDescription("Warning ID").setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("announce")
        .setDescription("Post a staff announcement embed.")
        .addStringOption((option) =>
          option
            .setName("title")
            .setDescription("Announcement title")
            .setRequired(true),
        )
        .addStringOption((option) =>
          option
            .setName("message")
            .setDescription("Announcement text")
            .setRequired(true),
        )
        .addChannelOption((option) =>
          option
            .setName("channel")
            .setDescription("Announcement channel")
            .addChannelTypes(
              ChannelType.GuildText,
              ChannelType.GuildAnnouncement,
            )
            .setRequired(false),
        )
        .addStringOption((option) =>
          option
            .setName("color")
            .setDescription("Hex color, example: #55ff55")
            .setRequired(false),
        ),
    ),
].map((command) => command.toJSON());

const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);

async function deployCommands() {
  try {
    console.log("Refreshing CTHC slash commands...");

    await rest.put(
      Routes.applicationGuildCommands(
        process.env.CLIENT_ID,
        process.env.GUILD_ID,
      ),
      { body: commands },
    );

    console.log("Slash commands deployed successfully.");
  } catch (error) {
    console.error("Failed to deploy commands:");
    console.error(error);
  }
}

deployCommands();
