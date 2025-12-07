export type Task = {
  id: string;
  text: string;
  completed: boolean;
  createdAt: Date;
};

export type Habit = {
  id: string;
  text: string;
  completions: Date[];
  createdAt: Date;
};
