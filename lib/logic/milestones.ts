import { MilestoneDef } from '../types';

export function checkMilestones(
  capital: number,
  milestones: MilestoneDef[],
  starsAlreadyEarned: number
): { newlyUnlocked: MilestoneDef[]; starsEarned: number } {
  const newlyUnlocked: MilestoneDef[] = [];
  let stars = starsAlreadyEarned;

  for (const milestone of milestones) {
    if (milestone.star <= stars) continue;
    if (milestone.star !== stars + 1) break; // must unlock in order
    if (capital >= milestone.capitalThreshold) {
      newlyUnlocked.push(milestone);
      stars = milestone.star;
    } else {
      break;
    }
  }

  return { newlyUnlocked, starsEarned: stars };
}
