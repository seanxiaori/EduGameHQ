export const FLAG_QUIZ_PATH = '/flag-quiz-games/';
export const flagQuizGameSlugs = [
  'flags-quiz',
  'kids-country-flag-quiz',
  'guess-flag-game',
  '195-country-flag-quiz',
  'find-the-flag-world-cup-2022',
  'world-cup-flag-match',
] as const;

interface GameEditorial {
  title: string;
  description: string;
  steps: readonly string[];
  tip: string;
  flagCollection?: boolean;
}

export const gameEditorial: Partial<Record<string, GameEditorial>> = {
  'tidal-trace': {
    title: 'Tidal Trace – Play the Spatial Memory Grid Game',
    description: 'Find the buoys from memory in Tidal Trace, a free 4×4 memory grid game. Recall their positions and follow the tide across eight keyboard or mouse puzzles.',
    steps: [
      'Pick Study chart. Remember the marked buoy positions until the chart hides, or choose Untimed study to take as long as you need.',
      'Click squares to mark them, or move with the arrow keys and press Space. When a current is shown, shift the whole pattern one square in its direction.',
      'Choose Check chart or press Enter to verify your answer. Your browser saves the next unfinished chart.',
    ],
    tip: 'Picture nearby buoys as a single shape. When the current changes, move the whole shape without changing the spaces between buoys.',
  },
  'spectral-horn': {
    title: 'Spectral Horn – Play the Light Refraction Game',
    description: 'Bend light through prisms and mirrors in Spectral Horn. Play 17 interactive optics puzzles about refraction, reflection, and mixing light.',
    steps: [
      'Choose Play to open the first experiment, or resume from your first unfinished one.',
      'Drag the prism to move it and drag its outer ring to rotate it. On a keyboard, use the arrow keys to move and Q or E to rotate.',
      'Aim the right color of light into each sensor and hold it there until all sensors charge.',
    ],
    tip: 'In the first experiment, move the horn up into the beam. Rotate its tip clockwise in small steps until the green sensor charges.',
  },
  onoff: {
    title: 'ONOFF – Play the Free Switch Platformer',
    description: 'Run, jump, and switch between two sets of platforms in ONOFF, a free 25-level keyboard puzzle platformer. The next level saves in your desktop browser.',
    steps: [
      'Click Start Game or click inside the game and press Enter.',
      'Move with A and D or the Left and Right arrows. Jump with W or Up.',
      'Press Space to switch which platforms and spikes are solid. Reach the square portal to advance.',
    ],
    tip: 'For the first gap, hold Right and jump from the edge. In later rooms, switch layers while in midair to land on a platform that was inactive.',
  },
  'animal-matching': {
    title: 'Animal Memory Match – Flip Cards and Find Pairs',
    description: 'Flip animal cards and find two of the same animal. Remember where each animal was hiding and match every pair to clear the board.',
    steps: [
      'Turn over two cards to see which animals are hiding underneath.',
      'If the animals differ, remember both positions before choosing again.',
      'When you find a familiar animal, return to the place where you saw its partner.',
    ],
    tip: 'Name each animal and its spot aloud, such as “lion, top left.”',
  },
  'memory-match-game': {
    title: 'Memory Match – Online Card Pair Matching Game',
    description: 'Turn over illustrated cards and remember where their pictures are. Find identical pairs to clear the board in this online memory matching game.',
    steps: [
      'Flip two cards and compare their pictures.',
      'If the pictures differ, remember which row each one was in.',
      'Pair a new card with a picture you remember, and continue until all pairs are found.',
    ],
    tip: 'Work across one row at a time so the cards you have seen are easier to locate.',
  },
  'piles-of-mahjong-jhb': {
    title: 'Piles of Mahjong – Match Three Tiles Online',
    description: 'Clear a stack by matching three identical mahjong tiles. Plan around the seven-slot tray so you have room for the next match.',
    steps: [
      'Select a tile to move it into the tray at the bottom.',
      'Collect three copies of a tile to clear those spaces.',
      'Clear the stack before the tray fills up with unmatched tiles.',
    ],
    tip: 'Locate a possible third tile before picking up a pair, especially when the tray is nearly full.',
  },
  'soccer-random': {
    title: 'Soccer Random – Play the Two-Player Football Game',
    description: 'Play a two-player soccer game with bouncy physics and unpredictable rounds. Time your jumps to connect with the ball and score.',
    steps: [
      'Choose one-player mode or share a keyboard in two-player mode.',
      'In two-player mode, use W for the first team and the Up Arrow for the second.',
      'Adjust your timing as the field, ball, or players change between rounds.',
    ],
    tip: 'Wait until the ball is close enough to reach before you jump.',
  },
  'flags-quiz': {
    title: 'Flags Quiz – Identify Country Flags',
    description: 'Identify the country shown by each flag. Use colors, stripe direction, and symbols as clues, then review the flags you confused.',
    steps: [
      'Look at the flag and note which colors and shapes are visible.',
      'Select the country that matches the flag.',
      'After a miss, compare the correct answer with the country you chose and name one visual difference.',
    ],
    tip: 'When two flags share colors, look at how the colors are arranged before guessing.',
    flagCollection: true,
  },
  'kids-country-flag-quiz': {
    title: 'Kids Country Flag Quiz – World Flags for Beginners',
    description: 'A country flag quiz for kids who are learning to recognize national flags. Try naming the country from one symbol or color pattern at a time.',
    steps: [
      'Study the flag on screen and identify one detail that stands out.',
      'Choose the country you think it represents.',
      'Say the correct country name aloud and describe the clue you will remember.',
    ],
    tip: 'Play with a partner. One person describes the flag and the other guesses the country.',
    flagCollection: true,
  },
  'guess-flag-game': {
    title: 'Guess Flag Game – Name the Country From Its Flag',
    description: 'Guess the country from a flag picture. Focus on distinctive features such as a maple leaf, a sun, or the order of colored bands.',
    steps: [
      'Look at the flag before choosing a country.',
      'Use the answer buttons to submit the country name.',
      'For a flag you missed, remember the country together with one detail that distinguishes it.',
    ],
    tip: 'If you recognize the colors but are unsure of the country, check for an emblem or an off-center symbol.',
    flagCollection: true,
  },
  '195-country-flag-quiz': {
    title: '195 Country Flag Quiz – World Flag Practice',
    description: 'Test how many national flags you recognize with a quiz about 195 countries. Use a world map afterward to place unfamiliar countries.',
    steps: [
      'Identify each flag from its pattern, colors, or emblem.',
      'Choose the matching country and note the flags you did not recognize.',
      'Find two missed countries on a world map before starting another practice round.',
    ],
    tip: 'Keep a short review list. Revisit unfamiliar countries instead of trying to memorize the whole set in one sitting.',
    flagCollection: true,
  },
  'find-the-flag-world-cup-2022': {
    title: 'Find the Flag – 2022 World Cup Countries',
    description: 'Recognize flags of countries that took part in the 2022 football World Cup. Choose competitive mode for a score challenge or fun mode for practice.',
    steps: [
      'Choose fun mode to practice freely or competitive mode to aim for a higher score.',
      'Find the flag that matches the World Cup country named in the prompt.',
      'Connect unfamiliar flags with the teams you saw and retry the ones you missed.',
    ],
    tip: 'Try grouping the participating countries by continent after a round.',
    flagCollection: true,
  },
  'world-cup-flag-match': {
    title: 'World Cup Flag Match – Match Three Flags',
    description: 'Match three identical national flags in a row to score points. To practice geography, name the flags as you match them.',
    steps: [
      'Scan the board for three matching flags you can line up.',
      'Make the match and look at the new arrangement for your next move.',
      'Pause between moves to name a country whose flag you recognize.',
    ],
    tip: 'Look at the symbol as well as the colors. Flags with similar colors can represent different countries.',
    flagCollection: true,
  },
  'kobadoo-flags': {
    title: 'Kobadoo Flags – Remember the Flag Sequence',
    description: 'Memorize a sequence of world flags and select them in the order shown. Practice flag recognition and recall in the same round.',
    steps: [
      'Watch the flags appear and remember their order.',
      'Select the flags in the same sequence.',
      'On another attempt, try remembering the sequence as a short list of country names.',
    ],
    tip: 'Group a long sequence into shorter chunks, then recall each chunk in order.',
    flagCollection: true,
  },
  'guess-capitals': {
    title: 'Guess the Capitals – Country and Capital City Quiz',
    description: 'Practice matching capital cities and countries. Use the difficulty levels to start with familiar pairs and then review harder ones.',
    steps: [
      'Select a difficulty and read each capital or country prompt.',
      'Choose the matching place.',
      'Repeat the missed pairs in both directions, from country to capital and back.',
    ],
    tip: 'Check the location on a map when the largest city and capital turn out to be different.',
    flagCollection: true,
  },
  'github-multiplication-game': {
    title: 'Multiplication Game – Practice Times Tables',
    description: 'Practice multiplication facts by solving short problems and checking your score. Use each round to spot the times tables you want to review.',
    steps: [
      'Read the two factors and work out their product.',
      'Submit your answer and check the feedback.',
      'Remember which facts you hesitated on and practice those before trying another round.',
    ],
    tip: 'If 7 × 8 is hard to recall, work from 5 × 8 plus 2 × 8 and check that you get the same product.',
  },
  'mathtrainer': {
    title: 'Math Trainer – Free Arithmetic Practice for Kids',
    description: 'Practice addition, subtraction, multiplication, or division in a browser. Pick a number range that matches what you are learning.',
    steps: [
      'Choose an operation and a number range.',
      'Solve the prompt and check whether your answer is correct.',
      'Repeat the same setting until the exercises feel comfortable, then try a larger range.',
    ],
    tip: 'Check subtraction with addition, and check division with multiplication.',
  },
};
