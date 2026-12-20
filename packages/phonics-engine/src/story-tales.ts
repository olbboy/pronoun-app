import { STORY_TALES_PART_1 } from './story-tales-part1.ts';
import { STORY_TALES_PART_2 } from './story-tales-part2.ts';
import { STORY_TALES_PART_3 } from './story-tales-part3.ts';
import type { StoryTale } from './types.ts';

/**
 * Complete 34/34 Classic Vietnamese Children's Stories ("Truyện Kể").
 * Organized across 4 warm storybook themes with numbered chapters, tappable word-by-word
 * Montessori spelling, kid-friendly vocabulary glossaries, morals, and interactive questions.
 */
export const STORY_TALES: readonly StoryTale[] = [
  ...STORY_TALES_PART_1,
  ...STORY_TALES_PART_2,
  ...STORY_TALES_PART_3,
];

export function findStoryTaleById(id: string): StoryTale | undefined {
  return STORY_TALES.find((s) => s.id === id);
}
