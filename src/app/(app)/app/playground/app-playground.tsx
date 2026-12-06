import "@/app/(marketing)/playground/playground.css";
import {
  FernwayPlayground,
  type SavedSnippetItem,
} from "@/components/playground/fernway-playground";
import type { LearningLesson } from "@/lib/playground/lessons";

interface AppPlaygroundProps {
  userId: string;
  lessons: LearningLesson[];
  initialSnippets: SavedSnippetItem[];
  /** `?mentor=1` from the nav and the dashboard: land with the mentor open. */
  mentorOpen?: boolean;
}

export function AppPlayground({
  userId,
  lessons,
  initialSnippets,
  mentorOpen = false,
}: AppPlaygroundProps) {
  return (
    <FernwayPlayground
      lessons={lessons}
      userId={userId}
      initialSnippets={initialSnippets}
      host="app"
      initialMentorOpen={mentorOpen}
    />
  );
}