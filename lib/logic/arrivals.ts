function parseLabelToMinutes(label: string): number {
  const match = label.match(/^(\d{1,2}):?(\d{2})? (AM|PM)$/);
  if (!match) throw new Error(`bad time label: ${label}`);
  let hour = parseInt(match[1], 10);
  const minute = match[2] ? parseInt(match[2], 10) : 0;
  const period = match[3];
  if (period === 'AM' && hour === 12) hour = 0;
  if (period === 'PM' && hour !== 12) hour += 12;
  return hour * 60 + minute;
}

function minutesToLabel(totalMinutes: number): string {
  const hour24 = Math.floor(totalMinutes / 60);
  const minute = totalMinutes % 60;
  const period = hour24 >= 12 ? 'PM' : 'AM';
  let hour12 = hour24 % 12;
  if (hour12 === 0) hour12 = 12;
  return `${hour12}:${String(minute).padStart(2, '0')} ${period}`;
}

export function generateArrivalTimes(
  count: number,
  dayWindow: { startLabel: string; endLabel: string },
  rng: () => number
): string[] {
  if (count === 0) return [];

  const startMin = parseLabelToMinutes(dayWindow.startLabel);
  const endMin = parseLabelToMinutes(dayWindow.endLabel);
  const span = endMin - startMin;

  const minutesList: number[] = [];
  for (let i = 0; i < count; i++) {
    minutesList.push(startMin + Math.floor(rng() * (span + 1)));
  }
  minutesList.sort((a, b) => a - b);

  return minutesList.map(minutesToLabel);
}
