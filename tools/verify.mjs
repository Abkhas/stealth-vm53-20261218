// Cover numbers are measured, not claimed. This sums the campaign
// tables and runs the patience bot over all 384 levels, then prints
// the totals the cover is allowed to print.
// Run: node tools/verify.mjs
import { TOTALS } from '../game/campaign-reading-rooms.js';
import { LIBRARIAN_KINDS } from '../game/librarians-and-timers.js';
import { verifyAll } from '../game/bot-verifies-every-level.js';
import { recoveryCurve } from '../game/suspicion-and-cooling.js';

const report = {
  ...TOTALS,
  librarianKinds: LIBRARIAN_KINDS.length,
  bot: verifyAll(),
  recovery: recoveryCurve(),
};

console.log(JSON.stringify(report, null, 2));

if (report.bot.unseen !== report.bot.levels) {
  console.error(`bot failed: ${report.bot.unseen}/${report.bot.levels} unseen`);
  process.exit(1);
}
if (report.levels !== 384 || report.medals !== 1152) {
  console.error('campaign totals drifted from the cover');
  process.exit(1);
}
