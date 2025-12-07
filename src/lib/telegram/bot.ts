// src/lib/telegram/bot.ts
import TelegramBot from "node-telegram-bot-api";

const token = process.env.TELEGRAM_BOT_TOKEN as string;

// This instance is used for setting the webhook and sending messages.
// We don't use polling because we're using a webhook.
const bot = new TelegramBot(token);

export default bot;
