export type BisindoLetter =
  | 'C'
  | 'I'
  | 'L'
  | 'O'
  | 'U'
  | 'V'
  | 'A'
  | 'T'
  | 'X'
  | 'F'
  | 'W'
  | 'Y'
  | 'E'
  | 'D'
  | 'P'
  | 'H'
  | 'M'
  | 'N'
  | 'B'
  | 'G'
  | 'K'
  | 'Q'
  | 'R'
  | 'S'
  | 'J'
  | 'Z';

export type MoodType = 'semangat' | 'biasa' | 'lelah';

export interface Profile {
  id: string;
  username: string;
  xp: number;
  streak: number;
  current_mood: MoodType | null;
  created_at: string;
  digital_breaks_count?: number;
}

export interface Lesson {
  id: string;
  title: string;
  order_index: number;
  target_letters: BisindoLetter[];
  xp_reward: number;
  subtitle?: string;
}

export interface UserProgress {
  id: string;
  user_id: string;
  lesson_id: string;
  is_completed: boolean;
  completed_at: string | null;
}

export type QuestionType = 'multiple-choice' | 'camera-practice';

export interface LessonQuestion {
  id: string;
  type: QuestionType;
  targetLetter: BisindoLetter;
  options?: BisindoLetter[];
}

export interface SessionSummaryData {
  lesson: Lesson;
  xpEarned: number;
  accuracy: number;
  durationSeconds: number;
  lettersPracticed: BisindoLetter[];
}
