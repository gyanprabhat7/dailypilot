// src/app/api/telegram/webhook/route.ts
import { NextResponse } from "next/server";
import bot from "@/lib/telegram/bot";
import TelegramBot from "node-telegram-bot-api";
import { adminDb, adminAuth } from "@/lib/firebase/admin";
import { Timestamp, FieldValue } from "firebase-admin/firestore";
import { processMessageWithNLP } from "@/lib/openai/nlp";
import { transcribeAudio } from "@/lib/openai/transcription";

async function findUserByChatId(chatId: number) {
  const usersRef = adminDb.collection("users");
  const snapshot = await usersRef.where("telegramChatId", "==", chatId).limit(1).get();
  if (snapshot.empty) {
    return null;
  }
  return snapshot.docs[0];
}

async function handleTextMessage(chatId: number, text: string) {
    // Handle special commands first
    if (text === "/start") {
      await bot.sendMessage(
        chatId,
        "Welcome to DailyPilot AI! Go to your web dashboard to get the command to connect your account."
      );
      return;
    }
    
    if (text.startsWith("/connect ")) {
      const uid = text.split(" ")[1];
      if (!uid) {
        await bot.sendMessage(chatId, "Invalid command. Please provide your connection code.");
        return;
      }

      try {
        await adminAuth.getUser(uid);
        const userRef = adminDb.collection("users").doc(uid);
        await userRef.update({ telegramChatId: chatId });
        await bot.sendMessage(chatId, "Your account has been successfully connected!");
      } catch (error) {
        console.error("Error connecting account:", error);
        await bot.sendMessage(chatId, "Connection failed. Please check your connection code and try again.");
      }
      return;
    }

    // From here, process messages with NLP
    const userDoc = await findUserByChatId(chatId);
    if (!userDoc) {
      await bot.sendMessage(chatId, "Your Telegram account is not connected. Please use the /connect command from your web dashboard.");
      return;
    }

    const { intent, args } = await processMessageWithNLP(text);
    const userRef = adminDb.collection("users").doc(userDoc.id);

    switch (intent) {
      case "create_task":
        const taskText = args.task_text;
        if (taskText) {
          const newTask = { text: taskText, completed: false, createdAt: Timestamp.now() };
          await userRef.collection("tasks").add(newTask);
          await userRef.update({ points: FieldValue.increment(10) });
          await bot.sendMessage(chatId, `Task added: "${taskText}" (+10 points)`);
        } else {
          await bot.sendMessage(chatId, "I couldn't figure out what task you wanted to add. Please try again.");
        }
        break;

      case "list_tasks":
        const tasksSnapshot = await userRef.collection("tasks").where('completed', '==', false).orderBy("createdAt", "desc").get();
        if (tasksSnapshot.empty) {
          await bot.sendMessage(chatId, "You have no pending tasks.");
        } else {
          let taskMessage = "Your pending tasks:\n";
          tasksSnapshot.forEach(doc => {
            taskMessage += `- ${doc.data().text}\n`;
          });
          await bot.sendMessage(chatId, taskMessage);
        }
        break;

      case "create_habit":
        const habitText = args.habit_text;
        if (habitText) {
          const newHabit = { text: habitText, completions: [], createdAt: Timestamp.now() };
          await userRef.collection("habits").add(newHabit);
          await userRef.update({ points: FieldValue.increment(20) });
          await bot.sendMessage(chatId, `Habit added: "${habitText}" (+20 points)`);
        } else {
          await bot.sendMessage(chatId, "I couldn't figure out what habit you wanted to add. Please try again.");
        }
        break;

      case "list_habits":
        const habitsSnapshot = await userRef.collection("habits").orderBy("createdAt", "desc").get();
        if (habitsSnapshot.empty) {
          await bot.sendMessage(chatId, "You are not tracking any habits yet.");
        } else {
          let habitMessage = "Your current habits:\n";
          habitsSnapshot.forEach(doc => {
            habitMessage += `- ${doc.data().text}\n`;
          });
          await bot.sendMessage(chatId, habitMessage);
        }
        break;

      case "create_reminder":
        const { reminder_text, reminder_time } = args;
        if (reminder_text && reminder_time) {
          const dueAt = new Date(reminder_time);
          const newReminder = {
            text: reminder_text,
            dueAt: Timestamp.fromDate(dueAt),
            sent: false,
            createdAt: Timestamp.now(),
          };
          await userRef.collection("reminders").add(newReminder);
          await bot.sendMessage(chatId, `Ok, I will remind you to "${reminder_text}" at ${dueAt.toLocaleString()}.`);
        } else {
          await bot.sendMessage(chatId, "I couldn't figure out the reminder. Please specify what you want to be reminded of and when.");
        }
        break;

      case "list_reminders":
        const remindersSnapshot = await userRef.collection("reminders").where('sent', '==', false).orderBy("dueAt", "asc").get();
        if (remindersSnapshot.empty) {
          await bot.sendMessage(chatId, "You have no upcoming reminders.");
        } else {
          let reminderMessage = "Your upcoming reminders:\n";
          remindersSnapshot.forEach(doc => {
            const data = doc.data();
            reminderMessage += `- ${data.text} at ${data.dueAt.toDate().toLocaleString()}\n`;
          });
          await bot.sendMessage(chatId, reminderMessage);
        }
        break;
      
      case "get_points":
        const userData = (await userRef.get()).data();
        const points = userData?.points || 0;
        await bot.sendMessage(chatId, `You have ${points} points.`);
        break;

      default:
        await bot.sendMessage(chatId, "Sorry, I'm not sure how to help with that. You can try adding a task, habit, or reminder.");
        break;
    }
}

export async function POST(request: Request) {
  try {
    const update: TelegramBot.Update = await request.json();

    if (update.message) {
      const chatId = update.message.chat.id;
      let text = update.message.text;

      // If it's a voice message, transcribe it
      if (update.message.voice) {
        const fileId = update.message.voice.file_id;
        const fileLink = await bot.getFileLink(fileId);
        const transcribedText = await transcribeAudio(fileLink);
        if (transcribedText) {
          text = transcribedText;
          await bot.sendMessage(chatId, `Heard: "${text}"`);
        } else {
          await bot.sendMessage(chatId, "Sorry, I couldn't understand the audio. Please try again.");
          return NextResponse.json({ status: "ok" });
        }
      }

      if (text) {
        await handleTextMessage(chatId, text);
      }
    }

    return NextResponse.json({ status: "ok" });
  } catch (error) {
    console.error("Error processing Telegram update:", error);
    return NextResponse.json(
      { status: "error", message: "Internal Server Error" },
      { status: 500 }
    );
  }
}
