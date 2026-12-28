// Every room in order. Legend: # wall, S start, E exit, abce plates and ABC doors,
// ~ floor that breaks behind you, 1 2 3 where the selves begin, o the marks they must all reach, T telephone, G dawn.
// n is how many selves the room needs; tools/check.js proves one fewer is not enough.
export const CHAPTERS = [
  { name: 'The house', pal: 'rose' }, { name: 'The long rooms', pal: 'sea' }, { name: 'Thin floors', pal: 'lilac' },
  { name: 'Under', pal: 'under' }, { name: 'The last door', pal: 'ember' },
];
export const LEVELS = [
  { ch: 0, name: 'The hall', n: 1, map: ['  E  ', '.....', '.###.', '...#.', '##.#.', 'S....'] },
  { ch: 0, name: 'The plate', n: 2, map: ['   E ', '.....', '.#.#.', '.e...', '..#..', '..S..'] },
  { ch: 0, name: 'A staircase of you', n: 3, map: ['  E  ', '.....', '..e..', '##A##', '.....', 'a.S..'] },
  { ch: 0, name: 'Two errands', n: 2, map: ['E      ', '.A.....', '.###A##', '.#...e.', '.#.....', '.#...S.', '.#a....'] },
  { ch: 0, name: 'Three errands', n: 2, toll: 0, map: ['     E ', 'eb..#..', '###.#..', 'S....#.', '..a.#..', '....#B#', '....A..'] },

  { ch: 1, name: 'Knock knock', n: 2, map: [' E   ', 'S.B..', '.b#..', '###..', '###e.'] },
  { ch: 1, name: 'The far plate', n: 2, map: ['  E  ', '..S#.', '.....', '#.###', '...A.', '.##.#', '.#eA.', 'a#.#.'] },
  { ch: 1, name: 'Both hands full', n: 3, map: ['E    ', '..#a.', '#A#..', '.e#.#', '#A#..', '.Se..'] },
  { ch: 1, name: 'Pantry', n: 3, map: ['E      ', '.#.#.cc', '.#S#...', '.#.....', '..C#e..', '.#.#...'] },
  { ch: 1, name: 'After you. No, after you', n: 2, toll: 1, map: ['E    ', '..B..', '###A#', '.B.B.', '#A##.', 'a.e#.', 'S.b#.'] },

  { ch: 2, name: 'In step', n: 2, map: ['   E  ', 'e.....', '.....#', '##~###', '..S...'] },
  { ch: 2, name: 'One plank', n: 3, map: ['E     ', '.#.b#a', '.~...B', 'S#..#.', '##A##.', '.e..#.'] },
  { ch: 2, name: 'The hard one', n: 2, map: ['  E    ', 'ea..#.b', 'B##A#..', '....#.#', 'c..SC..', '....A..'] },
  { ch: 2, name: 'The front door', n: 3, toll: 2, front: 1, map: [' E    ', '..B...', '##.###', '...#..', 'a..#.e', '.b.SA#', '...#..'] },

  { ch: 3, name: 'The one who stayed', stay: 1 },
  { ch: 3, name: 'Together', who: [2, 1], map: ['.o.o.', '.....', '.#...', '1..2.'] },
  { ch: 3, name: 'Hold still for me', who: [2, 1], map: ['....A.1', '.##oo##', '2......', '......#', '.......', 'a..#...', '.......'] },
  { ch: 3, name: 'The small one', who: [2, 1, 0], map: ['....#', '.#3.#', '.#o#.', '.####', 'o12.o'] },
  { ch: 3, name: 'Facing you', who: [2, 1, 0], mirror: [0, 0, 1], map: ['......', '#..3o.', '2..~..', '1#o..#', '.o#.##'] },
  { ch: 3, name: 'Contrary', who: [2, 1, 0], mirror: [0, 0, 1], map: ['...Ao', '...#.', '1.2.#', '.#..a', '..o3#', 'o##.#'] },
  { ch: 3, name: 'All of us at once', who: [2, 1, 0], mirror: [0, 0, 1], map: ['.#..#', '.##2o', '.a.1.', 'A.#..', 'o#.#o', '.#.3.'] },

  { ch: 4, name: 'The telephone', who: [2, 1, 0], call: 1, map: ['   E   ', '#..T..#', '.e.....', '###A###', '#12....', '..#..#a', '#.#.3..', '..#.a.#'] },
  { ch: 4, name: 'Outside', out: 1, who: [3], map: ['  X  ', '  .e ', '  .  ', '  1  ', '  .  ', '  .  ', '  G  '] },
];
export const MEADOW = ['   X   ', '...3e..', '.......', '.......', '.......', '.......', '.......', '.......'];
