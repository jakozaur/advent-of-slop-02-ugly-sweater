import type { Slogan } from './types';

// top is the setup (above the creature), bottom is the punchline (below it).
export const slogans: Slogan[] = [
  { id: 'spirit', name: 'Feel the spirit. Ignore the smell.', order: 10, top: ['FEEL THE', 'SPIRIT.'], bottom: ['IGNORE', 'THE SMELL.'] },
  { id: 'asleep', name: "He knows when you're asleep. So do I.", order: 20, top: ['HE KNOWS WHEN', "YOU'RE ASLEEP."], bottom: ['SO DO I.'] },
  { id: 'hr', name: 'HR has entered the chimney.', order: 30, top: ['HR HAS ENTERED'], bottom: ['THE CHIMNEY.'] },
  { id: 'package', name: 'Nice package. Batteries not included.', order: 40, top: ['NICE PACKAGE.'], bottom: ['BATTERIES NOT', 'INCLUDED.'] },
  { id: 'walls', name: 'I live in your walls. Merry Christmas.', order: 50, top: ['I LIVE IN', 'YOUR WALLS.'], bottom: ['MERRY', 'CHRISTMAS.'] },
  { id: 'groupchat', name: 'Santa saw the group chat.', order: 60, top: ['SANTA SAW THE'], bottom: ['GROUP CHAT.'] },
  { id: 'stocking', name: 'Stuff my stocking. Then leave quietly.', order: 70, top: ['STUFF MY', 'STOCKING.'], bottom: ['THEN LEAVE', 'QUIETLY.'] },
  { id: 'carpet', name: 'I survived the office party. The carpet did not.', order: 80, top: ['I SURVIVED THE', 'OFFICE PARTY.'], bottom: ['THE CARPET', 'DID NOT.'] },
  { id: 'feral', name: 'Feral but festive.', order: 90, top: ['FERAL'], bottom: ['BUT FESTIVE.'] },
  { id: 'mistletoe', name: 'Kiss me under the mistletoe. Sign the waiver first.', order: 100, top: ['KISS ME UNDER', 'THE MISTLETOE.'], bottom: ['SIGN THE', 'WAIVER FIRST.'] },
  { id: 'email', name: 'As per my last email: ho. Ho. Ho.', order: 110, top: ['AS PER MY', 'LAST EMAIL:'], bottom: ['HO. HO. HO.'] },
  { id: 'bin', name: 'Found it in the bin. Wrapped it for you.', order: 120, top: ['FOUND IT IN', 'THE BIN.'], bottom: ['WRAPPED IT', 'FOR YOU.'] },
  { id: 'yule', name: 'Yule regret this.', order: 130, top: ['YULE'], bottom: ['REGRET THIS.'] },
  { id: 'chestnuts', name: 'Ask me about my chestnuts.', order: 140, top: ['ASK ME ABOUT'], bottom: ['MY CHESTNUTS.'] },
  { id: 'spreadsheet', name: "I'm on the naughty spreadsheet.", order: 150, top: ["I'M ON THE", 'NAUGHTY'], bottom: ['SPREADSHEET.'] },
  { id: 'invited', name: 'Nobody invited me. And yet.', order: 160, top: ['NOBODY', 'INVITED ME.'], bottom: ['AND YET.'] },
  { id: 'deck', name: 'Deck the halls. Lower the standards.', order: 170, top: ['DECK', 'THE HALLS.'], bottom: ['LOWER THE', 'STANDARDS.'] },
  { id: 'inspection', name: 'I passed the vibe check. Not the health inspection.', order: 180, top: ['I PASSED THE', 'VIBE CHECK.'], bottom: ['NOT THE HEALTH', 'INSPECTION.'] },
  { id: 'deniability', name: 'All I want is plausible deniability.', order: 190, top: ['ALL I WANT IS'], bottom: ['PLAUSIBLE', 'DENIABILITY.'] },
  { id: 'bells', name: 'My bells are a liability.', order: 200, top: ['MY BELLS ARE'], bottom: ['A LIABILITY.'] },
  { id: 'trousers', name: 'Mandatory fun. Optional trousers.', order: 210, top: ['MANDATORY FUN.'], bottom: ['OPTIONAL', 'TROUSERS.'] },
  { id: 'mingle', name: 'Born to scurry. Forced to mingle.', order: 220, top: ['BORN TO', 'SCURRY.'], bottom: ['FORCED TO', 'MINGLE.'] },
  { id: 'unavailable', name: 'Emotionally unavailable. Physically festive.', order: 230, top: ['EMOTIONALLY', 'UNAVAILABLE.'], bottom: ['PHYSICALLY', 'FESTIVE.'] },
  { id: 'eggnog', name: "Not the eggnog talking. It's me.", order: 240, top: ['NOT THE EGGNOG', 'TALKING.'], bottom: ["IT'S ME."] },
];

// The knitted font only has these glyphs, and 14 of them is all that fits across the chest.
const LINE = /^[A-Z0-9 .,!?'&:-]{1,14}$/;
const seen = new Set<string>();
for (const s of slogans) {
  if (seen.has(s.id)) throw new Error(`slogans: duplicate id '${s.id}'`);
  seen.add(s.id);
  for (const [part, lines] of [['top', s.top], ['bottom', s.bottom]] as const) {
    if (lines.length < 1 || lines.length > 2) throw new Error(`slogans: '${s.id}' ${part} has ${lines.length} lines, need 1 or 2`);
    for (const line of lines) {
      if (!LINE.test(line) || line !== line.trim()) throw new Error(`slogans: '${s.id}' ${part} line '${line}' breaks the format (1-14 chars of A-Z 0-9 space . , ! ? ' - & :)`);
    }
  }
}
