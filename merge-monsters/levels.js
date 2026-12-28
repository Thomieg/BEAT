// The Test Levels page. need: how many of a kind it takes to melt. bag: [monster, how many], the only ones you get, in any order you like. goal: make this one to win. jar: who is already inside, [monster, x, y].
export const LEVELS = [
  { id: 'three', name: 'Three’s a party', need: 3, goal: 5, aim: 'Make a Mumble', sub: '3 of a kind melt', how: 'Two won’t do it here. It takes three of the same monster, all touching, to melt into the next one. Make a Mumble before the jar fills up.', odds: [.4, .74] },
  { id: 'opal', name: 'Opal on a budget', need: 2, goal: 8, aim: 'Make an Opal', sub: 'Only what’s in the tray', how: 'These are all the monsters you get. Tap one in the tray to pick who drops next, and turn everybody into one Opal.', bag: [[1, 3], [2, 3], [3, 4], [4, 3], [5, 2], [6, 1]], jar: [[1, 1.95, 1.2], [2, -1.25, 2.3], [3, .11, 3.4], [4, 1.27, 4.5]] }, // adds up to exactly one Opal. Biggest first and smallest first both fail; matching what is in the jar works
];
