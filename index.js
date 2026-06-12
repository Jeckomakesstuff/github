    require("dotenv").config({ quiet: true });

    const fs = require("node:fs");
    const path = require("node:path");

    const {
    Client,
    GatewayIntentBits,
    Events,
    ActivityType,
    EmbedBuilder,
    PermissionsBitField,
    PermissionFlagsBits,
    MessageFlags,
    ChannelType,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    } = require("discord.js");

    const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
    });

    const SHOPS_FILE = path.join(__dirname, "shops.json");
    const TICKETS_FILE = path.join(__dirname, "tickets.json");
    const WARNINGS_FILE = path.join(__dirname, "warnings.json");
    const PROFILES_FILE = path.join(__dirname, "profiles.json");
    const REPORTS_FILE = path.join(__dirname, "reports.json");

    const STAFF_ROLE_ID = process.env.STAFF_ROLE_ID || "";
    const MEMBER_ROLE_ID = process.env.MEMBER_ROLE_ID || "";
    const TICKET_CATEGORY_ID = process.env.TICKET_CATEGORY_ID || "";
    const REPORT_CATEGORY_ID = process.env.REPORT_CATEGORY_ID || "";

    const SERVER_ADDRESS = process.env.SERVER_ADDRESS || "199.115.74.31:25565";
    const SERVER_VERSION = process.env.SERVER_VERSION || "Java 26.1.2 (Fabric)";
    const BLUEMAP_URL = process.env.BLUEMAP_URL || "";
    const DONATE_URL =
    process.env.DONATE_URL || "https://bisecthosting.com/donate/7a89ffd9";
    const VOICE_CHAT_URL =
    process.env.VOICE_CHAT_URL ||
    "https://modrinth.com/plugin/simple-voice-chat/versions";

    const BUTTON_CREATE_APPLICATION = "cthc_create_application";
    const BUTTON_ACCEPT_APPLICATION = "cthc_accept_application";
    const BUTTON_DENY_APPLICATION = "cthc_deny_application";
    const BUTTON_CLOSE_TICKET = "cthc_close_ticket";

    const SHOP_CATEGORIES = [
    "Blocks",
    "Redstone",
    "Food",
    "Tools",
    "Enchants",
    "Mob Drops",
    "Nether",
    "End",
    "Services",
    "Other",
    ];

    function ensureJsonFile(filePath, fallbackValue) {
    if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, JSON.stringify(fallbackValue, null, 2));
    }
    }

    function loadJsonFile(filePath, fallbackValue) {
    ensureJsonFile(filePath, fallbackValue);

    try {
        const raw = fs.readFileSync(filePath, "utf8");
        return JSON.parse(raw);
    } catch (error) {
        console.error(`Could not read ${path.basename(filePath)}:`);
        console.error(error);

        const backupFile = path.join(
        __dirname,
        `${path.basename(filePath)}-backup-${Date.now()}.json`,
        );

        try {
        fs.copyFileSync(filePath, backupFile);
        console.log(`Backed up broken file to: ${backupFile}`);
        } catch {}

        fs.writeFileSync(filePath, JSON.stringify(fallbackValue, null, 2));
        return fallbackValue;
    }
    }

    function saveJsonFile(filePath, data) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    }

    function loadShops() {
    const data = loadJsonFile(SHOPS_FILE, []);
    return Array.isArray(data) ? data : [];
    }

    function saveShops(shops) {
    saveJsonFile(SHOPS_FILE, shops);
    }

    function loadTickets() {
    const data = loadJsonFile(TICKETS_FILE, []);
    return Array.isArray(data) ? data : [];
    }

    function saveTickets(tickets) {
    saveJsonFile(TICKETS_FILE, tickets);
    }

    function loadWarnings() {
    const data = loadJsonFile(WARNINGS_FILE, []);
    return Array.isArray(data) ? data : [];
    }

    function saveWarnings(warnings) {
    saveJsonFile(WARNINGS_FILE, warnings);
    }

    function loadProfiles() {
    const data = loadJsonFile(PROFILES_FILE, {});
    return data && typeof data === "object" && !Array.isArray(data) ? data : {};
    }

    function saveProfiles(profiles) {
    saveJsonFile(PROFILES_FILE, profiles);
    }

    function loadReports() {
    const data = loadJsonFile(REPORTS_FILE, []);
    return Array.isArray(data) ? data : [];
    }

    function saveReports(reports) {
    saveJsonFile(REPORTS_FILE, reports);
    }

    function makeShortId(prefix = "ID") {
    const random = Math.random().toString(36).slice(2, 7).toUpperCase();
    return `${prefix}-${random}`;
    }

    function makeShopId() {
    const random = Math.random().toString(36).slice(2, 6).toUpperCase();
    const time = Date.now().toString(36).slice(-4).toUpperCase();
    return `${time}${random}`;
    }

    function makeTicketId() {
    return makeShortId("APP");
    }

    function normalizeText(text) {
    return String(text ?? "")
        .toLowerCase()
        .replace(/^minecraft:/, "")
        .replaceAll("_", " ")
        .replace(/[^a-z0-9 ]/g, "")
        .replace(/\s+/g, " ")
        .trim();
    }

    function truncateText(text, maxLength) {
    const value = String(text ?? "");
    if (value.length <= maxLength) return value;
    return value.slice(0, Math.max(0, maxLength - 3)) + "...";
    }

    function cleanChannelName(text) {
    return (
        String(text ?? "player")
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 50) || "player"
    );
    }

    function parseHexColor(input) {
    if (!input) return 0x55ff55;

    const cleaned = input.replace("#", "").trim();

    if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) {
        return null;
    }

    return parseInt(cleaned, 16);
    }

    function userCanUseStaffCommands(interaction) {
    return interaction.memberPermissions?.has(
        PermissionsBitField.Flags.ManageGuild,
    );
    }

    function isStaffMember(member) {
    if (!member) return false;

    const hasManageGuild = member.permissions?.has(
        PermissionsBitField.Flags.ManageGuild,
    );

    const hasStaffRole = STAFF_ROLE_ID
        ? member.roles.cache.has(STAFF_ROLE_ID)
        : false;

    return Boolean(hasManageGuild || hasStaffRole);
    }

    function isShopOwnerOrStaff(interaction, shop) {
    return (
        shop.ownerId === interaction.user.id || userCanUseStaffCommands(interaction)
    );
    }

    function createRulesEmbed() {
    return new EmbedBuilder()
        .setColor(0x55ff55)
        .setTitle("📜 CLOSETOHERMITCRAFT | SERVER RULES & INFO")
        .setDescription(
        "## Server Information\n\n" +
            `**Server IP:** \`${SERVER_ADDRESS}\`\n\n` +
            `**Version:** ${SERVER_VERSION}\n\n` +
            `**BlueMap Live 3D Map:** ${BLUEMAP_URL || "Coming soon"}\n\n` +
            `**Voice Chat:** [Simple Voice Chat is heavily recommended for proximity chat!](${VOICE_CHAT_URL})\n\n` +
            "## In-Game Rules\n\n" +
            "**No Griefing or Stealing**\n" +
            "This is a zero-tolerance policy. Do not destroy other players' builds or take items from chests that do not belong to you.\n\n" +
            "**Trust-Based Economy**\n" +
            "The Shopping District runs entirely on diamonds. Take the item, leave the diamonds in the designated chest. Other ores/valuables may be accepted if the seller agrees.\n\n" +
            "**PvP Requires Consent**\n" +
            "No random killing or spawn camping. Both parties must agree to a fight.\n\n" +
            "**Pranking is Allowed, Malice is Not**\n" +
            "Harmless, funny pranks are encouraged. Pranks that destroy items, kill players, or ruin massive amounts of work are considered griefing.\n\n" +
            "**Client-Side Mods**\n" +
            "Optimization mods and quality-of-life mods are allowed. Cheats such as X-Ray, KillAura, or Fly hacks will result in a permanent ban.\n\n" +
            "## Discord Rules\n\n" +
            "Treat everyone with respect. Keep channels on-topic and avoid spamming.\n\n" +
            "[Follow Discord's Terms of Service.](https://discord.com/terms)\n\n" +
            "## Donations\n\n" +
            `Donations help run the server, with no pay-to-win aspects.\n${DONATE_URL}\n\n` +
            "**By applying to the server, you agree to follow all of these rules.**",
        )
        .setFooter({ text: "CloseToHermitCraft" })
        .setTimestamp();
    }

    function createServerEmbed(statusText = null) {
    const embed = new EmbedBuilder()
        .setColor(0x55ff55)
        .setTitle("🌍 CloseToHermitCraft Server Info")
        .setDescription(
        `**IP:** \`${SERVER_ADDRESS}\`\n` +
            `**Version:** ${SERVER_VERSION}\n` +
            `**Voice Chat:** [Simple Voice Chat](${VOICE_CHAT_URL})\n` +
            `**BlueMap:** ${BLUEMAP_URL ? `[Open map](${BLUEMAP_URL})` : "Coming soon"}\n` +
            `**Donate:** ${DONATE_URL}\n\n` +
            "Use `/status` to check live server status, `/faq` for help, `/shop find` for Shopping District items, and `/applypanel` to post the application panel.",
        )
        .setFooter({ text: "CTHC Utilities" })
        .setTimestamp();

    if (statusText) {
        embed.addFields({ name: "Live status", value: statusText });
    }

    return embed;
    }

    function createFaqEmbed(topic = "all") {
    const normalizedTopic = normalizeText(topic || "all");
    const embed = new EmbedBuilder()
        .setColor(0x55ff55)
        .setTitle("❓ CTHC FAQ")
        .setFooter({ text: "CloseToHermitCraft Help" })
        .setTimestamp();

    const entries = {
        apply: {
        name: "How do I apply?",
        value:
            "Go to the applications channel and click **Create Ticket**. Fill in the questions, attach build screenshots if possible, then wait for staff to review it.",
        },
        server: {
        name: "What is the server IP and version?",
        value: `IP: \`${SERVER_ADDRESS}\`\nVersion: **${SERVER_VERSION}**`,
        },
        rules: {
        name: "Where are the rules?",
        value:
            "Use `/rules` or check the rules channel. Applying means you agree to the rules.",
        },
        shops: {
        name: "How does the Shopping District bot work?",
        value:
            "Use `/shop add` to register what you sell, `/shop find` to search for items, `/shop restock` when stocked, `/shop soldout` when empty, and `/shop edit` to update listings.",
        },
        voice: {
        name: "Do I need Simple Voice Chat?",
        value: `It is heavily recommended for proximity chat. Download it here: ${VOICE_CHAT_URL}`,
        },
        bluemap: {
        name: "Where is BlueMap?",
        value: BLUEMAP_URL
            ? `BlueMap: ${BLUEMAP_URL}`
            : "BlueMap will be uploaded soon.",
        },
        donations: {
        name: "Can I donate?",
        value: `Yes. Donations help keep the server running and are not pay-to-win.\n${DONATE_URL}`,
        },
    };

    if (normalizedTopic === "all") {
        embed.setDescription("Here are the most useful CTHC help topics.");
        embed.addFields(Object.values(entries));
        return embed;
    }

    const entry = entries[normalizedTopic];

    if (!entry) {
        embed.setDescription("Unknown FAQ topic. Try `/faq topic:All`.");
        return embed;
    }

    embed.addFields(entry);
    return embed;
    }

    function createApplicationPanelEmbed() {
    return new EmbedBuilder()
        .setColor(0x55ff55)
        .setTitle("📝 CloseToHermitCraft Applications")
        .setDescription(
        "**Ready to join CloseToHermitCraft?**\n\n" +
            "We use an application process to ensure we build a trustworthy and dedicated community.\n\n" +
            "## How to apply\n\n" +
            "1. Click the **Create Ticket** button below.\n" +
            "2. A private channel will be created for you.\n" +
            "3. Copy and paste the questions into your ticket and answer them.\n" +
            "4. Attach screenshots of previous builds if possible.\n\n" +
            "After applying, please be patient. Our admin team will review your application as soon as possible.",
        )
        .setFooter({ text: "CloseToHermitCraft Applications" })
        .setTimestamp();
    }

    function createApplicationFormatEmbed(user) {
    return new EmbedBuilder()
        .setColor(0x55ff55)
        .setTitle("📝 CTHC Application Format")
        .setDescription(
        `Welcome ${user}, and thanks for applying to **CloseToHermitCraft**!\n\n` +
            "Please copy the format below, paste it in this ticket, and answer every question.\n\n" +
            "```txt\n" +
            "What is your Minecraft IGN (In-Game Name)?\n" +
            "How old are you?\n" +
            "What is your main playstyle? (Builder, Redstoner, Explorer, Jack-of-all-trades, etc.)\n" +
            "Why do you want to join CloseToHermitCraft specifically?\n" +
            "Please attach some of your previous builds.\n" +
            "Have you read and do you agree to the server rules?\n" +
            "```\n\n" +
            "**Useful tips:**\n" +
            "• Be honest and detailed.\n" +
            "• Build screenshots help a lot.\n" +
            "• Staff may ask follow-up questions.\n" +
            "• Do not spam staff while waiting.",
        )
        .setFooter({ text: "CTHC Application Ticket" })
        .setTimestamp();
    }

    function createApplicationPanelButtons() {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
        .setCustomId(BUTTON_CREATE_APPLICATION)
        .setLabel("Create Ticket")
        .setEmoji("📝")
        .setStyle(ButtonStyle.Success),
    );
    }

    function createTicketStaffButtons() {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
        .setCustomId(BUTTON_ACCEPT_APPLICATION)
        .setLabel("Accept")
        .setEmoji("✅")
        .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
        .setCustomId(BUTTON_DENY_APPLICATION)
        .setLabel("Deny")
        .setEmoji("❌")
        .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
        .setCustomId(BUTTON_CLOSE_TICKET)
        .setLabel("Close")
        .setEmoji("🔒")
        .setStyle(ButtonStyle.Secondary),
    );
    }

    function findOpenTicketByUser(userId) {
    const tickets = loadTickets();
    return tickets.find(
        (ticket) => ticket.userId === userId && ticket.status === "open",
    );
    }

    function findTicketByChannel(channelId) {
    const tickets = loadTickets();
    return tickets.find(
        (ticket) =>
        ticket.channelId === channelId &&
        ticket.status !== "closed" &&
        ticket.status !== "missing_channel",
    );
    }

    function upsertTicket(ticketData) {
    const tickets = loadTickets();
    const index = tickets.findIndex((ticket) => ticket.id === ticketData.id);

    if (index === -1) {
        tickets.push(ticketData);
    } else {
        tickets[index] = {
        ...tickets[index],
        ...ticketData,
        updatedAt: new Date().toISOString(),
        };
    }

    saveTickets(tickets);
    }

    function updateTicketByChannel(channelId, changes) {
    const tickets = loadTickets();
    const index = tickets.findIndex((ticket) => ticket.channelId === channelId);

    if (index === -1) return null;

    tickets[index] = {
        ...tickets[index],
        ...changes,
        updatedAt: new Date().toISOString(),
    };

    saveTickets(tickets);
    return tickets[index];
    }

    async function createApplicationTicket(interaction) {
    const existingTicket = findOpenTicketByUser(interaction.user.id);

    if (existingTicket) {
        const existingChannel = interaction.guild.channels.cache.get(
        existingTicket.channelId,
        );

        if (existingChannel) {
        await interaction.reply({
            content: `You already have an open application ticket: ${existingChannel}`,
            flags: MessageFlags.Ephemeral,
        });
        return;
        }

        updateTicketByChannel(existingTicket.channelId, {
        status: "missing_channel",
        });
    }

    const ticketId = makeTicketId();
    const channelName = `application-${cleanChannelName(interaction.user.username)}-${ticketId.toLowerCase().replace("app-", "")}`;

    const permissionOverwrites = [
        {
        id: interaction.guild.id,
        deny: [PermissionFlagsBits.ViewChannel],
        },
        {
        id: interaction.user.id,
        allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.EmbedLinks,
        ],
        },
        {
        id: interaction.client.user.id,
        allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.ManageChannels,
            PermissionFlagsBits.EmbedLinks,
        ],
        },
    ];

    if (STAFF_ROLE_ID) {
        permissionOverwrites.push({
        id: STAFF_ROLE_ID,
        allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.EmbedLinks,
            PermissionFlagsBits.ManageChannels,
        ],
        });
    }

    const channelOptions = {
        name: channelName,
        type: ChannelType.GuildText,
        topic: `CTHC application ticket for ${interaction.user.tag} | ${ticketId}`,
        permissionOverwrites,
    };

    if (TICKET_CATEGORY_ID) {
        channelOptions.parent = TICKET_CATEGORY_ID;
    }

    const ticketChannel = await interaction.guild.channels.create(channelOptions);

    const ticketData = {
        id: ticketId,
        channelId: ticketChannel.id,
        userId: interaction.user.id,
        userTag: interaction.user.tag,
        status: "open",
        applicationSubmitted: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    upsertTicket(ticketData);

    const staffMention = STAFF_ROLE_ID ? `<@&${STAFF_ROLE_ID}>` : "Staff";

    await ticketChannel.send({
        content: `${interaction.user} ${staffMention}`,
        embeds: [createApplicationFormatEmbed(interaction.user)],
        components: [createTicketStaffButtons()],
    });

    await interaction.reply({
        content: `Your private application ticket has been created: ${ticketChannel}`,
        flags: MessageFlags.Ephemeral,
    });
    }

    async function acceptApplication(interaction) {
    if (!isStaffMember(interaction.member)) {
        await interaction.reply({
        content: "Only staff can accept applications.",
        flags: MessageFlags.Ephemeral,
        });
        return;
    }

    const ticket = findTicketByChannel(interaction.channel.id);

    if (!ticket) {
        await interaction.reply({
        content: "This channel is not an application ticket.",
        flags: MessageFlags.Ephemeral,
        });
        return;
    }

    const member = await interaction.guild.members
        .fetch(ticket.userId)
        .catch(() => null);
    let roleMessage =
        "\n\nNo member role is configured, so I did not give a role.";

    if (member && MEMBER_ROLE_ID) {
        try {
        await member.roles.add(MEMBER_ROLE_ID);
        roleMessage = "\n\nThe configured member role was also given.";
        } catch (error) {
        console.error("Could not add member role:");
        console.error(error);
        roleMessage =
            "\n\nThe application was accepted, but I could not give the configured member role.";
        }
    }

    updateTicketByChannel(interaction.channel.id, {
        status: "accepted",
        acceptedBy: interaction.user.id,
    });

    await interaction.reply({
        content:
        `✅ Application accepted by ${interaction.user}.\n\n` +
        `<@${ticket.userId}>, welcome to **CloseToHermitCraft**! Staff will give you the next steps soon.` +
        roleMessage,
    });

    if (member) {
        await member
        .send(
            "✅ Your CloseToHermitCraft application was accepted! Welcome to CTHC.",
        )
        .catch(() => {});
    }
    }

    async function denyApplication(interaction) {
    if (!isStaffMember(interaction.member)) {
        await interaction.reply({
        content: "Only staff can deny applications.",
        flags: MessageFlags.Ephemeral,
        });
        return;
    }

    const ticket = findTicketByChannel(interaction.channel.id);

    if (!ticket) {
        await interaction.reply({
        content: "This channel is not an application ticket.",
        flags: MessageFlags.Ephemeral,
        });
        return;
    }

    const member = await interaction.guild.members
        .fetch(ticket.userId)
        .catch(() => null);

    updateTicketByChannel(interaction.channel.id, {
        status: "denied",
        deniedBy: interaction.user.id,
    });

    await interaction.reply({
        content:
        `❌ Application denied by ${interaction.user}.\n\n` +
        `<@${ticket.userId}>, thanks for applying. Unfortunately, your application was not accepted at this time.`,
    });

    if (member) {
        await member
        .send(
            "❌ Thanks for applying to CloseToHermitCraft. Unfortunately, your application was not accepted at this time.",
        )
        .catch(() => {});
    }
    }

    async function closeTicket(interaction) {
    const ticket = findTicketByChannel(interaction.channel.id);

    if (!ticket) {
        await interaction.reply({
        content: "This channel is not an application ticket.",
        flags: MessageFlags.Ephemeral,
        });
        return;
    }

    const isTicketOwner = ticket.userId === interaction.user.id;

    if (!isTicketOwner && !isStaffMember(interaction.member)) {
        await interaction.reply({
        content: "Only the applicant or staff can close this ticket.",
        flags: MessageFlags.Ephemeral,
        });
        return;
    }

    updateTicketByChannel(interaction.channel.id, {
        status: "closed",
        closedBy: interaction.user.id,
    });

    await interaction.reply({
        content: "🔒 Closing this ticket in 5 seconds...",
    });

    setTimeout(() => {
        interaction.channel
        .delete("CTHC application ticket closed")
        .catch(() => {});
    }, 5000);
    }

    async function handleApplicationMessage(message) {
    if (message.author.bot || !message.guild) return;

    const ticket = findTicketByChannel(message.channel.id);

    if (!ticket) return;
    if (ticket.userId !== message.author.id) return;
    if (ticket.applicationSubmitted) return;

    updateTicketByChannel(message.channel.id, {
        applicationSubmitted: true,
        submittedAt: new Date().toISOString(),
    });

    const staffMention = STAFF_ROLE_ID ? `<@&${STAFF_ROLE_ID}>` : "staff";

    await message.channel.send(
        `✅ Thanks for your application, ${message.author}! We will be with you soon.\n\n${staffMention}, a new application is ready for review.`,
    );
    }

    function formatShopLine(shop) {
    const dimension = shop.dimension || "Overworld";
    const shopName = shop.shopName || "Unnamed Shop";
    const category = shop.category || "Other";
    const stock = shop.stock ? shop.stock : "Unknown";
    const notes = shop.notes ? `\n**Notes:** ${shop.notes}` : "";
    const statusEmoji = shop.status === "soldout" ? "🔴" : "🟢";
    const statusText = shop.status === "soldout" ? "Sold out" : "In stock";

    return (
        `${statusEmoji} **${shop.item}**\n` +
        `**Status:** ${statusText}\n` +
        `**Price:** ${shop.price}\n` +
        `**Shop:** ${shopName}\n` +
        `**Category:** ${category}\n` +
        `**Coords:** ${dimension} \`${shop.x} ${shop.y} ${shop.z}\`\n` +
        `**Owner:** <@${shop.ownerId}>\n` +
        `**Stock:** ${stock}\n` +
        `**ID:** \`${shop.id}\`` +
        notes
    );
    }

    function addShopFields(embed, shops) {
    const limited = shops.slice(0, 10);

    for (const shop of limited) {
        embed.addFields({
        name: `${shop.status === "soldout" ? "🔴" : "🟢"} ${truncateText(shop.item, 90)}`,
        value: truncateText(formatShopLine(shop), 1000),
        });
    }

    if (shops.length > 10) {
        embed.addFields({
        name: "More results",
        value: `Showing 10 of ${shops.length} results. Try a more specific search.`,
        });
    }
    }

    function createShopResultsEmbed(title, shops, emptyMessage) {
    const embed = new EmbedBuilder()
        .setColor(0x55ff55)
        .setTitle(title)
        .setFooter({ text: "CTHC Shopping District" })
        .setTimestamp();

    if (shops.length === 0) {
        embed.setDescription(emptyMessage);
        return embed;
    }

    addShopFields(embed, shops);
    return embed;
    }

    function findShopById(shops, id) {
    const normalizedId = String(id).trim().toUpperCase();
    return shops.find((shop) => shop.id.toUpperCase() === normalizedId);
    }

    function applyShopUpdateFromOptions(shop, interaction) {
    const fields = [
        "item",
        "price",
        "shop_name",
        "category",
        "dimension",
        "stock",
        "notes",
    ];

    for (const field of fields) {
        const value = interaction.options.getString(field);
        if (value !== null) {
        if (field === "shop_name") {
            shop.shopName = value.trim();
        } else {
            shop[field] = value.trim();
        }
        }
    }

    const x = interaction.options.getInteger("x");
    const y = interaction.options.getInteger("y");
    const z = interaction.options.getInteger("z");

    if (x !== null) shop.x = x;
    if (y !== null) shop.y = y;
    if (z !== null) shop.z = z;

    if (shop.item) {
        shop.normalizedItem = normalizeText(shop.item);
    }

    shop.updatedAt = new Date().toISOString();
    }

    async function handleShopCommand(interaction) {
    const subcommand = interaction.options.getSubcommand();
    const shops = loadShops();

    if (subcommand === "add") {
        const item = interaction.options.getString("item", true).trim();
        const price = interaction.options.getString("price", true).trim();
        const x = interaction.options.getInteger("x", true);
        const y = interaction.options.getInteger("y", true);
        const z = interaction.options.getInteger("z", true);
        const shopName =
        interaction.options.getString("shop_name")?.trim() ||
        `${interaction.user.username}'s Shop`;
        const category = interaction.options.getString("category") || "Other";
        const dimension = interaction.options.getString("dimension") || "Overworld";
        const stock = interaction.options.getString("stock")?.trim() || "Unknown";
        const notes = interaction.options.getString("notes")?.trim() || "";

        if (item.length > 80) {
        await interaction.reply({
            content: "Item name is too long. Keep it under 80 characters.",
            flags: MessageFlags.Ephemeral,
        });
        return;
        }

        if (price.length > 120) {
        await interaction.reply({
            content: "Price is too long. Example: `1 diamond per stack`.",
            flags: MessageFlags.Ephemeral,
        });
        return;
        }

        const shop = {
        id: makeShopId(),
        item,
        normalizedItem: normalizeText(item),
        price,
        x,
        y,
        z,
        dimension,
        shopName,
        category,
        stock,
        notes,
        status: "instock",
        ownerId: interaction.user.id,
        ownerTag: interaction.user.tag,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        };

        shops.push(shop);
        saveShops(shops);

        const embed = new EmbedBuilder()
        .setColor(0x55ff55)
        .setTitle("✅ Shop Listing Registered")
        .setDescription(formatShopLine(shop))
        .setFooter({ text: "CTHC Shopping District" })
        .setTimestamp();

        await interaction.reply({ embeds: [embed] });
        return;
    }

    if (subcommand === "find") {
        const query = interaction.options.getString("item", true);
        const category = interaction.options.getString("category");
        const normalizedQuery = normalizeText(query);

        const results = shops
        .filter((shop) => {
            const normalizedItem = shop.normalizedItem || normalizeText(shop.item);
            const matchesText =
            normalizedItem.includes(normalizedQuery) ||
            normalizedQuery.includes(normalizedItem) ||
            normalizeText(shop.shopName).includes(normalizedQuery) ||
            normalizeText(shop.notes).includes(normalizedQuery) ||
            normalizeText(shop.category).includes(normalizedQuery);

            const matchesCategory = category ? shop.category === category : true;
            return matchesText && matchesCategory;
        })
        .sort((a, b) => {
            if (a.status === "soldout" && b.status !== "soldout") return 1;
            if (a.status !== "soldout" && b.status === "soldout") return -1;
            return new Date(b.updatedAt) - new Date(a.updatedAt);
        });

        const embed = createShopResultsEmbed(
        `🔎 Shops selling: ${query}`,
        results,
        `No shops found for **${query}** yet. A shop owner can add one with \`/shop add\`.`,
        );

        await interaction.reply({ embeds: [embed] });
        return;
    }

    if (subcommand === "list") {
        const category = interaction.options.getString("category");
        const recent = shops
        .filter((shop) => (category ? shop.category === category : true))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        const title = category
        ? `🛒 Recent ${category} Listings`
        : "🛒 Recent Shopping District Listings";
        const embed = createShopResultsEmbed(
        title,
        recent,
        "No shop listings yet. Add one with `/shop add`.",
        );

        await interaction.reply({ embeds: [embed] });
        return;
    }

    if (subcommand === "categories") {
        const counts = SHOP_CATEGORIES.map((category) => ({
        category,
        count: shops.filter((shop) => (shop.category || "Other") === category)
            .length,
        }));

        const embed = new EmbedBuilder()
        .setColor(0x55ff55)
        .setTitle("🧭 Shop Categories")
        .setDescription(
            counts.map((row) => `**${row.category}:** ${row.count}`).join("\n") ||
            "No listings yet.",
        )
        .setFooter({ text: "Use /shop list category:<category>" })
        .setTimestamp();

        await interaction.reply({ embeds: [embed] });
        return;
    }

    if (subcommand === "random") {
        if (shops.length === 0) {
        await interaction.reply({
            content: "No shop listings yet.",
            flags: MessageFlags.Ephemeral,
        });
        return;
        }

        const shop = shops[Math.floor(Math.random() * shops.length)];
        const embed = new EmbedBuilder()
        .setColor(0x55ff55)
        .setTitle("🎲 Random Shop Listing")
        .setDescription(formatShopLine(shop))
        .setFooter({ text: "CTHC Shopping District" })
        .setTimestamp();

        await interaction.reply({ embeds: [embed] });
        return;
    }

    if (subcommand === "mine") {
        const mine = shops
        .filter((shop) => shop.ownerId === interaction.user.id)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        const embed = createShopResultsEmbed(
        "📦 Your Shop Listings",
        mine,
        "You have not registered any shop listings yet. Use `/shop add`.",
        );

        await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
        return;
    }

    if (subcommand === "owner") {
        const user = interaction.options.getUser("user", true);
        const owned = shops
        .filter((shop) => shop.ownerId === user.id)
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

        const embed = createShopResultsEmbed(
        `🏪 Listings by ${user.username}`,
        owned,
        `${user} has no shop listings yet.`,
        );

        await interaction.reply({ embeds: [embed] });
        return;
    }

    if (subcommand === "info") {
        const id = interaction.options.getString("id", true);
        const shop = findShopById(shops, id);

        if (!shop) {
        await interaction.reply({
            content: `No shop listing found with ID \`${id}\`.`,
            flags: MessageFlags.Ephemeral,
        });
        return;
        }

        const embed = new EmbedBuilder()
        .setColor(0x55ff55)
        .setTitle(`🧾 Shop Listing: ${shop.item}`)
        .setDescription(formatShopLine(shop))
        .setFooter({ text: "CTHC Shopping District" })
        .setTimestamp();

        await interaction.reply({ embeds: [embed] });
        return;
    }

    if (["edit", "restock", "soldout", "remove"].includes(subcommand)) {
        const id = interaction.options.getString("id", true);
        const index = shops.findIndex(
        (listing) => listing.id.toUpperCase() === id.trim().toUpperCase(),
        );

        if (index === -1) {
        await interaction.reply({
            content: `No shop listing found with ID \`${id}\`.`,
            flags: MessageFlags.Ephemeral,
        });
        return;
        }

        const shop = shops[index];

        if (!isShopOwnerOrStaff(interaction, shop)) {
        await interaction.reply({
            content:
            "You can only update your own listings. Staff can update any listing.",
            flags: MessageFlags.Ephemeral,
        });
        return;
        }

        if (subcommand === "remove") {
        shops.splice(index, 1);
        saveShops(shops);
        await interaction.reply({
            content: `Removed listing \`${shop.id}\` for **${shop.item}**.`,
            flags: MessageFlags.Ephemeral,
        });
        return;
        }

        if (subcommand === "soldout") {
        shop.status = "soldout";
        shop.stock = "Sold out";
        shop.updatedAt = new Date().toISOString();
        }

        if (subcommand === "restock") {
        shop.status = "instock";
        shop.stock =
            interaction.options.getString("stock")?.trim() || "Restocked";
        shop.updatedAt = new Date().toISOString();
        }

        if (subcommand === "edit") {
        applyShopUpdateFromOptions(shop, interaction);
        }

        shops[index] = shop;
        saveShops(shops);

        const embed = new EmbedBuilder()
        .setColor(0x55ff55)
        .setTitle("✅ Shop Listing Updated")
        .setDescription(formatShopLine(shop))
        .setFooter({ text: "CTHC Shopping District" })
        .setTimestamp();

        await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }
    }

    function createProfileEmbed(user, profile) {
    const hasProfile = Boolean(profile);
    const embed = new EmbedBuilder()
        .setColor(0x55ff55)
        .setTitle(`👤 CTHC Profile: ${user.username}`)
        .setThumbnail(user.displayAvatarURL({ size: 128 }))
        .setFooter({ text: "CloseToHermitCraft Profiles" })
        .setTimestamp();

    if (!hasProfile) {
        embed.setDescription(
        `${user} has not created a profile yet.\n\nUse \`/profile set\` to create one.`,
        );
        return embed;
    }

    const baseValue = profile.basePublic ? profile.base || "Not set" : "Hidden";

    embed.addFields(
        { name: "Minecraft IGN", value: profile.ign || "Not set", inline: true },
        { name: "Playstyle", value: profile.playstyle || "Not set", inline: true },
        { name: "Timezone", value: profile.timezone || "Not set", inline: true },
        { name: "Main Shop", value: profile.shop || "Not set", inline: true },
        {
        name: "Favorite Block",
        value: profile.favoriteBlock || "Not set",
        inline: true,
        },
        { name: "Base", value: baseValue, inline: true },
        {
        name: "About",
        value: truncateText(profile.about || "No bio yet.", 1000),
        },
    );

    if (profile.updatedAt) {
        embed.addFields({
        name: "Last Updated",
        value: new Date(profile.updatedAt).toLocaleString(),
        inline: false,
        });
    }

    return embed;
    }

    async function handleProfileCommand(interaction) {
    const subcommand = interaction.options.getSubcommand();
    const profiles = loadProfiles();

    if (subcommand === "set") {
        const existing = profiles[interaction.user.id] || {
        userId: interaction.user.id,
        userTag: interaction.user.tag,
        createdAt: new Date().toISOString(),
        };

        const updates = {
        ign: interaction.options.getString("ign"),
        playstyle: interaction.options.getString("playstyle"),
        shop: interaction.options.getString("shop"),
        base: interaction.options.getString("base"),
        favoriteBlock: interaction.options.getString("favorite_block"),
        timezone: interaction.options.getString("timezone"),
        about: interaction.options.getString("about"),
        };

        for (const [key, value] of Object.entries(updates)) {
        if (value !== null) {
            const cleaned = value.trim();
            if (cleaned.length > 500 && key === "about") {
            await interaction.reply({
                content:
                "Your about text is too long. Keep it under 500 characters.",
                flags: MessageFlags.Ephemeral,
            });
            return;
            }
            if (cleaned.length > 120 && key !== "about") {
            await interaction.reply({
                content: `The ${key} field is too long. Keep it under 120 characters.`,
                flags: MessageFlags.Ephemeral,
            });
            return;
            }
            existing[key] = cleaned;
        }
        }

        const basePublic = interaction.options.getString("base_public");
        if (basePublic !== null) {
        existing.basePublic = basePublic === "yes";
        } else if (typeof existing.basePublic !== "boolean") {
        existing.basePublic = false;
        }

        existing.userTag = interaction.user.tag;
        existing.updatedAt = new Date().toISOString();
        profiles[interaction.user.id] = existing;
        saveProfiles(profiles);

        await interaction.reply({
        embeds: [createProfileEmbed(interaction.user, existing)],
        flags: MessageFlags.Ephemeral,
        });
        return;
    }

    if (subcommand === "view") {
        const user = interaction.options.getUser("user") || interaction.user;
        await interaction.reply({
        embeds: [createProfileEmbed(user, profiles[user.id])],
        });
        return;
    }

    if (subcommand === "mine") {
        await interaction.reply({
        embeds: [
            createProfileEmbed(interaction.user, profiles[interaction.user.id]),
        ],
        flags: MessageFlags.Ephemeral,
        });
        return;
    }

    if (subcommand === "reset") {
        if (!profiles[interaction.user.id]) {
        await interaction.reply({
            content: "You do not have a profile to reset.",
            flags: MessageFlags.Ephemeral,
        });
        return;
        }

        delete profiles[interaction.user.id];
        saveProfiles(profiles);

        await interaction.reply({
        content: "Your CTHC profile has been deleted.",
        flags: MessageFlags.Ephemeral,
        });
    }
    }

    function formatReportLine(report) {
    const proof = report.proof ? `\n**Proof:** ${report.proof}` : "";
    const coords = report.coords ? `\n**Coords:** ${report.coords}` : "";
    const resolution = report.resolution
        ? `\n**Resolution:** ${report.resolution}`
        : "";
    const channel = report.channelId
        ? `\n**Channel:** <#${report.channelId}>`
        : "";

    return (
        `**ID:** \`${report.id}\`\n` +
        `**Status:** ${report.status}\n` +
        `**Type:** ${report.type || "Other"}\n` +
        `**Reported Player:** ${report.reportedPlayer}\n` +
        `**Reason:** ${report.reason}\n` +
        `**Reported By:** <@${report.reporterId}>\n` +
        `**Created:** ${new Date(report.createdAt).toLocaleString()}` +
        proof +
        coords +
        channel +
        resolution
    );
    }

    function createReportEmbed(report) {
    const color =
        report.status === "open"
        ? 0xff5555
        : report.status === "closed"
            ? 0x55ff55
            : 0xffaa00;
    return new EmbedBuilder()
        .setColor(color)
        .setTitle(`🚨 Player Report: ${report.id}`)
        .setDescription(formatReportLine(report))
        .setFooter({ text: "CTHC Reports" })
        .setTimestamp();
    }

    function createReportListEmbed(title, reports, emptyMessage) {
    const embed = new EmbedBuilder()
        .setColor(0xff5555)
        .setTitle(title)
        .setFooter({ text: "CTHC Reports" })
        .setTimestamp();

    if (reports.length === 0) {
        embed.setDescription(emptyMessage);
        return embed;
    }

    for (const report of reports.slice(0, 10)) {
        embed.addFields({
        name: `${report.status === "open" ? "🔴" : "🟢"} ${report.id} - ${truncateText(report.reportedPlayer, 60)}`,
        value: truncateText(
            `**Type:** ${report.type || "Other"}\n**Reason:** ${report.reason}\n**By:** <@${report.reporterId}>\n**Created:** ${new Date(report.createdAt).toLocaleString()}`,
            1000,
        ),
        });
    }

    if (reports.length > 10) {
        embed.addFields({
        name: "More reports",
        value: `Showing 10 of ${reports.length} reports.`,
        });
    }

    return embed;
    }

    async function createReportChannel(interaction, report) {
    if (!REPORT_CATEGORY_ID && !STAFF_ROLE_ID) return null;

    const permissionOverwrites = [
        { id: interaction.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
        {
        id: interaction.user.id,
        allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.EmbedLinks,
        ],
        },
        {
        id: interaction.client.user.id,
        allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.ManageChannels,
            PermissionFlagsBits.EmbedLinks,
        ],
        },
    ];

    if (STAFF_ROLE_ID) {
        permissionOverwrites.push({
        id: STAFF_ROLE_ID,
        allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.EmbedLinks,
            PermissionFlagsBits.ManageChannels,
        ],
        });
    }

    const channelOptions = {
        name: `report-${report.id.toLowerCase().replace("rep-", "")}`,
        type: ChannelType.GuildText,
        topic: `CTHC report ${report.id} by ${interaction.user.tag}`,
        permissionOverwrites,
    };

    if (REPORT_CATEGORY_ID) {
        channelOptions.parent = REPORT_CATEGORY_ID;
    }

    const channel = await interaction.guild.channels.create(channelOptions);
    const staffMention = STAFF_ROLE_ID ? `<@&${STAFF_ROLE_ID}>` : "Staff";
    await channel.send({
        content: `${interaction.user} ${staffMention}`,
        embeds: [createReportEmbed(report)],
    });

    return channel;
    }

    async function handleReportCommand(interaction) {
    const subcommand = interaction.options.getSubcommand();
    const reports = loadReports();

    if (subcommand === "create") {
        const reportedPlayer = interaction.options.getString("player", true).trim();
        const reason = interaction.options.getString("reason", true).trim();
        const type = interaction.options.getString("type") || "Other";
        const proof = interaction.options.getString("proof")?.trim() || "";
        const coords = interaction.options.getString("coords")?.trim() || "";

        if (reportedPlayer.length > 120 || reason.length > 1000) {
        await interaction.reply({
            content: "The report player/reason text is too long.",
            flags: MessageFlags.Ephemeral,
        });
        return;
        }

        const report = {
        id: makeShortId("REP"),
        status: "open",
        reportedPlayer,
        reason,
        type,
        proof,
        coords,
        reporterId: interaction.user.id,
        reporterTag: interaction.user.tag,
        channelId: "",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        };

        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        try {
        const channel = await createReportChannel(interaction, report);
        if (channel) report.channelId = channel.id;
        } catch (error) {
        console.error("Could not create report channel:");
        console.error(error);
        }

        reports.push(report);
        saveReports(reports);

        const channelText = report.channelId
        ? `\nPrivate report channel: <#${report.channelId}>`
        : "\nNo report category is configured, so staff can review this with `/report list`.";
        await interaction.editReply(
        `✅ Your report has been submitted. Staff will review it soon.\n**Report ID:** \`${report.id}\`${channelText}`,
        );
        return;
    }

    if (subcommand === "mine") {
        const mine = reports
        .filter((report) => report.reporterId === interaction.user.id)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        await interaction.reply({
        embeds: [
            createReportListEmbed(
            "🚨 Your Reports",
            mine,
            "You have not submitted any reports.",
            ),
        ],
        flags: MessageFlags.Ephemeral,
        });
        return;
    }

    if (!["list", "info", "close", "reopen"].includes(subcommand)) return;

    if (!isStaffMember(interaction.member)) {
        await interaction.reply({
        content: "Only staff can use this report command.",
        flags: MessageFlags.Ephemeral,
        });
        return;
    }

    if (subcommand === "list") {
        const openReports = reports
        .filter((report) => report.status === "open")
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        await interaction.reply({
        embeds: [
            createReportListEmbed(
            "🚨 Open Reports",
            openReports,
            "There are no open reports.",
            ),
        ],
        flags: MessageFlags.Ephemeral,
        });
        return;
    }

    const id = interaction.options.getString("id", true).trim().toUpperCase();
    const index = reports.findIndex((report) => report.id.toUpperCase() === id);

    if (index === -1) {
        await interaction.reply({
        content: `No report found with ID \`${id}\`.`,
        flags: MessageFlags.Ephemeral,
        });
        return;
    }

    const report = reports[index];

    if (subcommand === "info") {
        await interaction.reply({
        embeds: [createReportEmbed(report)],
        flags: MessageFlags.Ephemeral,
        });
        return;
    }

    if (subcommand === "close") {
        const resolution =
        interaction.options.getString("resolution")?.trim() || "Closed by staff.";
        report.status = "closed";
        report.resolution = resolution;
        report.closedBy = interaction.user.id;
        report.closedAt = new Date().toISOString();
        report.updatedAt = new Date().toISOString();
        reports[index] = report;
        saveReports(reports);

        if (report.channelId) {
        const channel = interaction.guild.channels.cache.get(report.channelId);
        if (channel?.isTextBased()) {
            await channel
            .send(
                `✅ Report \`${report.id}\` was closed by ${interaction.user}.\n**Resolution:** ${resolution}`,
            )
            .catch(() => {});
        }
        }

        await interaction.reply({
        content: `Closed report \`${report.id}\`.`,
        flags: MessageFlags.Ephemeral,
        });
        return;
    }

    if (subcommand === "reopen") {
        report.status = "open";
        report.resolution = "";
        report.closedBy = "";
        report.closedAt = "";
        report.updatedAt = new Date().toISOString();
        reports[index] = report;
        saveReports(reports);

        await interaction.reply({
        content: `Reopened report \`${report.id}\`.`,
        flags: MessageFlags.Ephemeral,
        });
    }
    }

    async function fetchMinecraftStatus() {
    const encodedAddress = encodeURIComponent(SERVER_ADDRESS);
    const url = `https://api.mcstatus.io/v2/status/java/${encodedAddress}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });

    if (!response.ok) {
        throw new Error(`Status API returned ${response.status}`);
    }

    return response.json();
    }

    function stripMotd(motd) {
    if (!motd) return "No MOTD found";
    if (typeof motd.clean === "string") return motd.clean;
    if (Array.isArray(motd.clean)) return motd.clean.join("\n");
    if (typeof motd.raw === "string") return motd.raw;
    return "No MOTD found";
    }

    async function handleStatusCommand(interaction) {
    await interaction.deferReply();

    try {
        const status = await fetchMinecraftStatus();
        const online = Boolean(status.online);
        const playersOnline = status.players?.online ?? 0;
        const playersMax = status.players?.max ?? "?";
        const version =
        status.version?.name_clean || status.version?.name_raw || SERVER_VERSION;
        const motd = stripMotd(status.motd);

        const embed = new EmbedBuilder()
        .setColor(online ? 0x55ff55 : 0xff5555)
        .setTitle(online ? "🟢 CTHC is online" : "🔴 CTHC is offline")
        .setDescription(
            `**IP:** \`${SERVER_ADDRESS}\`\n` +
            `**Players:** ${playersOnline}/${playersMax}\n` +
            `**Version:** ${version}\n` +
            `**MOTD:** ${truncateText(motd, 500)}`,
        )
        .setFooter({ text: "CloseToHermitCraft Live Status" })
        .setTimestamp();

        if (BLUEMAP_URL) {
        embed.addFields({ name: "BlueMap", value: BLUEMAP_URL });
        }

        await interaction.editReply({ embeds: [embed] });
    } catch (error) {
        console.error("Status command failed:");
        console.error(error);

        const embed = new EmbedBuilder()
        .setColor(0xffaa00)
        .setTitle("⚠️ Could not check server status")
        .setDescription(
            `I could not reach the status API right now.\n\n` +
            `**Server IP:** \`${SERVER_ADDRESS}\`\n` +
            "The Minecraft server may still be online; try joining directly.",
        )
        .setTimestamp();

        await interaction.editReply({ embeds: [embed] });
    }
    }

    async function handleStaffCommand(interaction) {
    if (!isStaffMember(interaction.member)) {
        await interaction.reply({
        content: "Only staff can use staff utilities.",
        flags: MessageFlags.Ephemeral,
        });
        return;
    }

    const subcommand = interaction.options.getSubcommand();

    if (subcommand === "clear") {
        const amount = interaction.options.getInteger("amount", true);
        const targetUser = interaction.options.getUser("user");

        if (!interaction.channel?.bulkDelete) {
        await interaction.reply({
            content: "I cannot clear messages in this channel.",
            flags: MessageFlags.Ephemeral,
        });
        return;
        }

        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        if (!targetUser) {
        const deleted = await interaction.channel.bulkDelete(amount, true);
        await interaction.editReply(`Deleted ${deleted.size} recent messages.`);
        return;
        }

        const messages = await interaction.channel.messages.fetch({ limit: 100 });
        const filtered = messages
        .filter((message) => message.author.id === targetUser.id)
        .first(amount);

        const deleted = await interaction.channel.bulkDelete(filtered, true);
        await interaction.editReply(
        `Deleted ${deleted.size} recent messages from ${targetUser}.`,
        );
        return;
    }

    if (subcommand === "lock") {
        const reason =
        interaction.options.getString("reason") || "No reason provided";

        await interaction.channel.permissionOverwrites.edit(interaction.guild.id, {
        SendMessages: false,
        });

        await interaction.reply(
        `🔒 Channel locked by ${interaction.user}.\n**Reason:** ${reason}`,
        );
        return;
    }

    if (subcommand === "unlock") {
        await interaction.channel.permissionOverwrites.edit(interaction.guild.id, {
        SendMessages: null,
        });

        await interaction.reply(`🔓 Channel unlocked by ${interaction.user}.`);
        return;
    }

    if (subcommand === "slowmode") {
        const seconds = interaction.options.getInteger("seconds", true);
        await interaction.channel.setRateLimitPerUser(seconds);
        await interaction.reply(
        seconds === 0
            ? "Slowmode disabled."
            : `Slowmode set to ${seconds} seconds.`,
        );
        return;
    }

    if (subcommand === "warn") {
        const user = interaction.options.getUser("user", true);
        const reason = interaction.options.getString("reason", true);
        const warnings = loadWarnings();
        const warning = {
        id: makeShortId("WARN"),
        userId: user.id,
        userTag: user.tag,
        moderatorId: interaction.user.id,
        moderatorTag: interaction.user.tag,
        reason,
        createdAt: new Date().toISOString(),
        };

        warnings.push(warning);
        saveWarnings(warnings);

        await interaction.reply(
        `⚠️ Warned ${user}.\n**ID:** \`${warning.id}\`\n**Reason:** ${reason}`,
        );
        await user
        .send(`⚠️ You received a warning in CTHC.\n**Reason:** ${reason}`)
        .catch(() => {});
        return;
    }

    if (subcommand === "warnings") {
        const user = interaction.options.getUser("user", true);
        const warnings = loadWarnings().filter(
        (warning) => warning.userId === user.id,
        );

        const embed = new EmbedBuilder()
        .setColor(0xffaa00)
        .setTitle(`⚠️ Warnings for ${user.username}`)
        .setFooter({ text: "CTHC Staff Utilities" })
        .setTimestamp();

        if (warnings.length === 0) {
        embed.setDescription("No warnings found.");
        } else {
        embed.setDescription(
            warnings
            .slice(-10)
            .map(
                (warning) =>
                `**ID:** \`${warning.id}\`\n**By:** <@${warning.moderatorId}>\n**Reason:** ${warning.reason}\n**Date:** ${new Date(warning.createdAt).toLocaleString()}`,
            )
            .join("\n\n"),
        );
        }

        await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
        return;
    }

    if (subcommand === "unwarn") {
        const id = interaction.options.getString("id", true).trim().toUpperCase();
        const warnings = loadWarnings();
        const index = warnings.findIndex(
        (warning) => warning.id.toUpperCase() === id,
        );

        if (index === -1) {
        await interaction.reply({
            content: `No warning found with ID \`${id}\`.`,
            flags: MessageFlags.Ephemeral,
        });
        return;
        }

        const [removed] = warnings.splice(index, 1);
        saveWarnings(warnings);

        await interaction.reply({
        content: `Removed warning \`${removed.id}\` for <@${removed.userId}>.`,
        flags: MessageFlags.Ephemeral,
        });
        return;
    }

    if (subcommand === "announce") {
        const title = interaction.options.getString("title", true);
        const message = interaction.options.getString("message", true);
        const channel =
        interaction.options.getChannel("channel") ?? interaction.channel;
        const color = parseHexColor(interaction.options.getString("color"));

        if (color === null) {
        await interaction.reply({
            content: "Invalid color. Use something like `#55ff55`.",
            flags: MessageFlags.Ephemeral,
        });
        return;
        }

        if (!channel?.isTextBased()) {
        await interaction.reply({
            content: "That channel cannot receive announcements.",
            flags: MessageFlags.Ephemeral,
        });
        return;
        }

        const embed = new EmbedBuilder()
        .setColor(color)
        .setTitle(title)
        .setDescription(message)
        .setFooter({ text: "CloseToHermitCraft Announcement" })
        .setTimestamp();

        await channel.send({ embeds: [embed] });
        await interaction.reply({
        content: `Announcement posted in ${channel}.`,
        flags: MessageFlags.Ephemeral,
        });
    }
    }

    client.once(Events.ClientReady, (readyClient) => {
    console.log(`CTHC bot is online as ${readyClient.user.tag}`);

    ensureJsonFile(SHOPS_FILE, []);
    ensureJsonFile(TICKETS_FILE, []);
    ensureJsonFile(WARNINGS_FILE, []);
    ensureJsonFile(PROFILES_FILE, {});
    ensureJsonFile(REPORTS_FILE, []);

    readyClient.user.setActivity("over CTHC", {
        type: ActivityType.Watching,
    });
    });

    client.on(Events.MessageCreate, async (message) => {
    try {
        await handleApplicationMessage(message);
    } catch (error) {
        console.error("Message handler error:");
        console.error(error);
    }
    });

    client.on(Events.InteractionCreate, async (interaction) => {
    try {
        if (interaction.isButton()) {
        if (interaction.customId === BUTTON_CREATE_APPLICATION) {
            await createApplicationTicket(interaction);
            return;
        }

        if (interaction.customId === BUTTON_ACCEPT_APPLICATION) {
            await acceptApplication(interaction);
            return;
        }

        if (interaction.customId === BUTTON_DENY_APPLICATION) {
            await denyApplication(interaction);
            return;
        }

        if (interaction.customId === BUTTON_CLOSE_TICKET) {
            await closeTicket(interaction);
            return;
        }

        return;
        }

        if (!interaction.isChatInputCommand()) return;

        if (interaction.commandName === "ping") {
        await interaction.reply({
            content: "Pong! CTHC bot is online.",
            flags: MessageFlags.Ephemeral,
        });
        return;
        }

        if (interaction.commandName === "server") {
        await interaction.reply({ embeds: [createServerEmbed()] });
        return;
        }

        if (interaction.commandName === "status") {
        await handleStatusCommand(interaction);
        return;
        }

        if (interaction.commandName === "faq") {
        const topic = interaction.options.getString("topic") || "all";
        await interaction.reply({ embeds: [createFaqEmbed(topic)] });
        return;
        }

        if (interaction.commandName === "rules") {
        if (!userCanUseStaffCommands(interaction)) {
            await interaction.reply({
            content: "Only staff can use this command.",
            flags: MessageFlags.Ephemeral,
            });
            return;
        }

        await interaction.channel.send({ embeds: [createRulesEmbed()] });
        await interaction.reply({
            content: "Rules embed posted.",
            flags: MessageFlags.Ephemeral,
        });
        return;
        }

        if (interaction.commandName === "applypanel") {
        if (!userCanUseStaffCommands(interaction)) {
            await interaction.reply({
            content: "Only staff can use this command.",
            flags: MessageFlags.Ephemeral,
            });
            return;
        }

        const channel =
            interaction.options.getChannel("channel") ?? interaction.channel;

        if (!channel || !channel.isTextBased()) {
            await interaction.reply({
            content: "That channel cannot receive the application panel.",
            flags: MessageFlags.Ephemeral,
            });
            return;
        }

        await channel.send({
            embeds: [createApplicationPanelEmbed()],
            components: [createApplicationPanelButtons()],
        });

        await interaction.reply({
            content: `Application panel posted in ${channel}.`,
            flags: MessageFlags.Ephemeral,
        });
        return;
        }

        if (interaction.commandName === "ticket") {
        const subcommand = interaction.options.getSubcommand();

        if (subcommand === "close") {
            await closeTicket(interaction);
            return;
        }
        }

        if (interaction.commandName === "profile") {
        await handleProfileCommand(interaction);
        return;
        }

        if (interaction.commandName === "report") {
        await handleReportCommand(interaction);
        return;
        }

        if (interaction.commandName === "shop") {
        await handleShopCommand(interaction);
        return;
        }

        if (interaction.commandName === "staff") {
        await handleStaffCommand(interaction);
        return;
        }

        if (interaction.commandName === "say") {
        if (!userCanUseStaffCommands(interaction)) {
            await interaction.reply({
            content: "Only staff can use this command.",
            flags: MessageFlags.Ephemeral,
            });
            return;
        }

        const message = interaction.options.getString("message", true);
        const channel =
            interaction.options.getChannel("channel") ?? interaction.channel;

        if (!channel || !channel.isTextBased()) {
            await interaction.reply({
            content: "That channel cannot receive messages.",
            flags: MessageFlags.Ephemeral,
            });
            return;
        }

        await channel.send(message);
        await interaction.reply({
            content: "Message sent.",
            flags: MessageFlags.Ephemeral,
        });
        return;
        }

        if (interaction.commandName === "embed") {
        if (!userCanUseStaffCommands(interaction)) {
            await interaction.reply({
            content: "Only staff can use this command.",
            flags: MessageFlags.Ephemeral,
            });
            return;
        }

        const title = interaction.options.getString("title", true);
        const description = interaction.options.getString("description", true);
        const colorInput = interaction.options.getString("color");
        const image = interaction.options.getString("image");
        const footer = interaction.options.getString("footer");
        const channel =
            interaction.options.getChannel("channel") ?? interaction.channel;

        if (!channel || !channel.isTextBased()) {
            await interaction.reply({
            content: "That channel cannot receive embeds.",
            flags: MessageFlags.Ephemeral,
            });
            return;
        }

        const color = parseHexColor(colorInput);

        if (color === null) {
            await interaction.reply({
            content: "Invalid color. Use a hex color like `#55ff55`.",
            flags: MessageFlags.Ephemeral,
            });
            return;
        }

        const embed = new EmbedBuilder()
            .setColor(color)
            .setTitle(title)
            .setDescription(description)
            .setTimestamp();

        if (image) embed.setImage(image);
        embed.setFooter({ text: footer || "CloseToHermitCraft" });

        await channel.send({ embeds: [embed] });
        await interaction.reply({
            content: "Embed sent.",
            flags: MessageFlags.Ephemeral,
        });
        return;
        }
    } catch (error) {
        console.error(error);

        const errorMessage = {
        content: "Something went wrong while running that command.",
        flags: MessageFlags.Ephemeral,
        };

        if (interaction.isRepliable()) {
        if (interaction.replied || interaction.deferred) {
            await interaction.followUp(errorMessage).catch(() => {});
        } else {
            await interaction.reply(errorMessage).catch(() => {});
        }
        }
    }
    });

    client.login(process.env.DISCORD_TOKEN);
