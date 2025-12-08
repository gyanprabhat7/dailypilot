// src/lib/openai/nlp.ts
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "create_task",
      description: "Create a new task. Use this for to-do items.",
      parameters: {
        type: "object",
        properties: {
          task_text: {
            type: "string",
            description: "The content of the task. e.g., 'Buy milk'",
          },
        },
        required: ["task_text"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_tasks",
      description: "List the user's pending tasks.",
      parameters: {
        type: "object",
        properties: {},
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_habit",
      description: "Create a new daily habit to track.",
      parameters: {
        type: "object",
        properties: {
          habit_text: {
            type: "string",
            description: "The content of the habit. e.g., 'Read for 15 minutes'",
          },
        },
        required: ["habit_text"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_habits",
      description: "List the user's current habits.",
      parameters: {
        type: "object",
        properties: {},
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_reminder",
      description: "Set a reminder for a specific time.",
      parameters: {
        type: "object",
        properties: {
          reminder_text: {
            type: "string",
            description: "The content of the reminder. e.g., 'Call John'",
          },
          reminder_time: {
            type: "string",
            description: "The time to set the reminder for, in ISO 8601 format. e.g., '2024-10-28T15:00:00Z'",
          },
        },
        required: ["reminder_text", "reminder_time"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_reminders",
      description: "List the user's upcoming reminders.",
      parameters: {
        type: "object",
        properties: {},
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_points",
      description: "Get the user's current point score.",
      parameters: {
        type: "object",
        properties: {},
        required: [],
      },
    },
  },
];

export async function processMessageWithNLP(message: string) {
  const response = await openai.chat.completions.create({
    model: "gpt-4", // Using a more powerful model for better tool use
    messages: [
        { 
            role: "system", 
            content: `You are an assistant that helps users manage their tasks, habits, and reminders. Today's date is ${new Date().toISOString()}.` 
        },
        { role: "user", content: message }
    ],
    tools: tools,
    tool_choice: "auto",
  });

  const toolCall = response.choices[0].message.tool_calls?.[0];

  if (toolCall && toolCall.type === 'function') {
    const functionName = toolCall.function.name;
    try {
      const args = JSON.parse(toolCall.function.arguments);
      return {
        intent: functionName,
        args: args,
      };
    } catch (error) {
      console.error("Error parsing tool call arguments:", error);
      return { intent: "unknown", args: {} };
    }
  }

  return { intent: "unknown", args: {} };
}

