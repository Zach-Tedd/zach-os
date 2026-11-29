import type { Activity } from '../components/HomeGirl';

/** Home Girl's lines for each activity. She rotates through them while you work. */
export const LINES: Record<Activity, string[]> = {
  laptop: [
    "Heads down with you. One problem at a time.",
    "You're building something real. Keep going.",
    "Close the other tabs. I'm guarding the door.",
    "Small commits, big progress.",
    "Stuck? Write down the next tiny step and do just that.",
  ],
  workout: [
    "Let's move! Breathe out on the effort.",
    "Strong body, sharp mind. You've got this.",
    "Water break when you need it, then back at it.",
    "Every rep counts. I'm counting with you.",
  ],
  shower: [
    "Fresh start. Today's a good day to win.",
    "Shower thoughts welcome. Tell me your best idea later.",
    "Get ready like it's launch day.",
  ],
  eat: [
    "Eat properly. Your brain runs on this.",
    "No screens. Just enjoy the food.",
    "Refuel well and the afternoon will thank you.",
  ],
  write: [
    "Assignments done early = stress-free evening.",
    "One question at a time. You're doing great.",
    "Write it messy first, then tidy it up.",
  ],
  read: [
    "Every page is a new idea in your toolbox.",
    "Underline one thing worth remembering.",
    "Reading time is investing time.",
  ],
  call: [
    "Speak clearly, smile. People feel it.",
    "Every conversation is a door. Open it.",
    "Answer, then give one real example with a number.",
    "Business moves when you follow up. Who needs a message today?",
  ],
  relax: [
    "Rest is part of the plan, not a break from it.",
    "Breathe. You've earned this pause.",
    "Free time, guilt-free. I've got the schedule.",
  ],
  sleep: [
    "It's late. Plan tomorrow and rest. I'll be here at 5.",
    "Sleep is the best productivity hack.",
  ],
};

export function milestoneLine(left: number, duration: number): string | null {
  if (left <= 5 && left > 0) return 'Last 5 minutes. Finish strong!';
  if (left <= 10 && left > 5) return '10 minutes left. Start wrapping up.';
  const half = duration / 2;
  if (Math.abs(duration - left - half) < 1.5) return "Halfway there. Look how far you've come!";
  return null;
}
