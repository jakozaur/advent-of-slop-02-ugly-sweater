// Catalogue copy for the chosen sweater: product name, blurb, price, care label, reviews.
// Everything is picked with a seeded generator, so a link reproduces the words as well as the wool.

export interface CopyInput {
  creature: { id: string; name: string };
  costume: { id: string; name: string };
  slogan: { name: string };
  palette: { name: string };
  seed: number;
}

export interface Review {
  stars: number;
  text: string;
  who: string;
}

export interface CatalogueCopy {
  name: string;
  code: string;
  blurb: string;
  price: string;
  was: string;
  terms: string;
  care: string[];
  reviews: Review[];
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashText(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

function pick<T>(rnd: () => number, items: readonly T[]): T {
  const item = items[Math.floor(rnd() * items.length)];
  if (item === undefined) throw new Error('pick: empty list');
  return item;
}

function pickSome<T>(rnd: () => number, items: readonly T[], n: number): T[] {
  const pool = [...items];
  const out: T[] = [];
  while (out.length < n && pool.length > 0) out.push(...pool.splice(Math.floor(rnd() * pool.length), 1));
  return out;
}

// Dropdown labels are sentence case ("Dumpster rat"); mid-sentence they lose the capital, unless it is a name.
const PROPER = /^(Santa|Christmas|Xmas|Rudolph|Krampus|Father|Mrs|Mr|Saint|St|North|Yule|Grinch|Elvis|Baby Jesus|Advent|Noel|Boxing|New Year|I )/;

function mid(name: string): string {
  return PROPER.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1);
}

function a(phrase: string): string {
  return `${/^[aeiou]/i.test(phrase) ? 'an' : 'a'} ${phrase}`;
}

/** The slogan as a quotation that also ends the sentence it sits in. */
function quote(slogan: string): string {
  return /[.!?]$/.test(slogan) ? `“${slogan}”` : `“${slogan}”.`;
}

export function catalogueCopy(input: CopyInput): CatalogueCopy {
  const creature = mid(input.creature.name);
  const costume = mid(input.costume.name);
  const yarn = mid(input.palette.name);
  const said = quote(input.slogan.name);
  // The figure decides the template; slogan and yarn only swap words, so changing them does not rewrite the page.
  const rnd = mulberry32(input.seed ^ hashText(`${input.creature.id}/${input.costume.id}`));

  const name = pick(rnd, [
    `${input.creature.name} as ${a(costume)}, crew-neck pullover`,
    `The ${creature} leisure jumper, ${costume} edition`,
    `His-or-hers ${creature} sweater with ${costume} trim`,
    `Easy-care ${creature} knit, shown as ${a(costume)}`,
    `Executive ${creature} pullover in the ${costume} style`,
  ]);

  const thousands = 2 + Math.floor(rnd() * 38);
  const blurb = pick(rnd, [
    `Knitted by machine and regretted by hand. ${cap(a(creature))} dressed as ${a(costume)} occupies the whole chest, where a pocket would have been more useful. The yarn is ${yarn}, a shade our dyer produced once and has declined to explain. Across it, in letters legible from the far end of a function room: ${said} Suitable for office parties, family photographs and any occasion you were hoping to leave early.`,
    `Our best seller among customers who lost a bet. The front panel shows ${a(creature)} as ${a(costume)}, at a size the designer called “unavoidable”. Finished in ${yarn} and generous across the chest, it clings only where you would rather it did not. The wording is knitted in, so it cannot be denied later: ${said}`,
    `Nobody asked for ${a(creature)} got up as ${a(costume)}, so we knitted ${thousands},000 of them. Each arrives in ${yarn}, pre-stretched at the neck and faintly warm. It pairs well with slacks, low lighting and the kind of confidence that cannot be taught. The message, for those still reading your chest: ${said}`,
    `A conversation piece, in the sense that conversations stop when you walk in. The ${creature} wears the ${costume} outfit with more dignity than you will manage. The colourway is ${yarn}, visible through most curtains. It will get you noticed under the mistletoe, and left alone there. Front and centre, in four-ply: ${said}`,
    `Warm in the way a crowded lift is warm. One ${creature}, one ${costume} outfit and about a mile of ${yarn} acrylic that crackles when you sit down. Handsome from across a car park. One size fits most, and it will find the parts it does not. Should anyone ask what you were thinking, the sweater answers for you: ${said}`,
    `Ideal for the wearer who has stopped asking permission. We put ${a(creature)} in ${a(costume)} costume on the front because the back was already taken by static. The ${yarn} yarn has been tested on relatives and found to cause comment. It says what the whole family is thinking, only louder: ${said}`,
  ]);

  const pence = pick(rnd, [987, 1487, 1987, 2487, 2999, 3987]);
  // The old price is the lower one: this catalogue marks things up, and each line owns up to it.
  const rise = pick(rnd, [300, 500, 700]);
  const wasPence = pence - rise;
  const weekly = pick(rnd, [29, 38, 49, 52]);
  const weeks = Math.ceil((pence * 1.4) / weekly);
  const price = money(pence);
  const was = pick(rnd, [
    `Was ${money(wasPence)}. Then we added the ${creature}.`,
    `Was ${money(wasPence)}. Demand fell, so we put it up.`,
    `Was ${money(wasPence)}. Up ${money(rise)} since the ${costume} outfit got an agent.`,
  ]);
  const terms = `Or ${weeks} weekly payments of ${weekly}p. Allow 28 days for delivery; Christmas will not.`;

  // One line about the creature, three about the wool: more than one and the list repeats its own joke.
  const care = [
    pick(rnd, [
      `Do not tumble dry. Do not make eye contact with the ${creature}.`,
      `Do not iron the ${creature}. It remembers.`,
      `May shed. So may the ${creature}.`,
    ]),
    ...pickSome(
      rnd,
      [
        'Hand wash cold. Apologise to it afterwards.',
        'Keep away from naked flames, candles and optimistic relatives.',
        'Dry flat, face down, in a room you rarely use.',
        'Static build-up is normal. Earth yourself before hugging.',
        'Colours will run. Let them go.',
        'Wash separately. Store separately. Wear separately, ideally.',
        'Not suitable for dry cleaning, wet cleaning or close inspection.',
        'If itching persists beyond Twelfth Night, remove the sweater.',
        `Do not bleach. ${cap(yarn)} is permanent, as far as we can tell.`,
        'Remove before operating machinery, a barbecue or a relationship.',
      ],
      3,
    ),
  ];

  const reviews = pickSome<Review>(
    rnd,
    [
      { stars: 5, text: 'Wore it to the office party. Was promoted the next morning, I think to get me off the sales floor.', who: 'Derek, Regional Sales' },
      { stars: 4, text: `My husband says the ${creature} watches him eat. I have stopped arguing.`, who: 'Maureen, three doors down' },
      { stars: 5, text: 'Bought it as a joke. The joke is now eleven years old and I am still wearing it.', who: 'Colin, Facilities' },
      { stars: 3, text: `The ${costume} outfit is very convincing. The ${creature} less so.`, who: 'A. Pemberton, by post' },
      { stars: 4, text: 'Itchy in places I did not know a sweater could reach.', who: 'Pat, Accounts Payable' },
      { stars: 5, text: 'My date left before the starters. Saved me a fortune.', who: 'Keith, table for one' },
      { stars: 5, text: 'Nobody sat next to me on the train all December. Would buy again.', who: 'Sandra, the 07:42' },
      { stars: 2, text: 'The vicar asked me to stand at the back. Further back.', who: 'Jean, second soprano' },
      { stars: 4, text: `It says ${quote(input.slogan.name)} Nobody has ever asked a follow-up question.`, who: 'Graham, Procurement' },
      { stars: 5, text: 'Arrived damp. Still five stars.', who: 'Name withheld, as requested' },
      { stars: 1, text: 'I have been photographed more this December than in the last forty years. None of the photographs are kind.', who: 'Trevor, Head of Compliance' },
      { stars: 4, text: 'Kept me very warm through a very cold reception.', who: 'Lynne, the in-laws' },
      { stars: 5, text: `Our dog will no longer enter the room. We have ordered a second one in ${yarn}.`, who: 'The Hendersons' },
    ],
    2,
  );

  const code = `RK-${String(1000 + (input.seed % 9000))}`;
  return { name, code, blurb, price, was, terms, care, reviews };
}

function cap(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function money(pence: number): string {
  return `£${(pence / 100).toFixed(2)}`;
}
