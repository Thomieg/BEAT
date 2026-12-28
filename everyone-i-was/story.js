// All the words. V is the voice on the line. In Under, 0/1/2 are the selves you left behind,
// named after what you chose to leave with them.
const V = 'v';
export const TOLLS = [
  { ask: 'The door is open, but it wants something first. One part of you stays in this room.', sub: 'Which one?', opts: [
    { id: 'draw', name: 'The one who drew on everything', tag: 'Drew on everything' },
    { id: 'dark', name: 'The one who wasn’t scared of the dark', tag: 'Not scared of the dark' },
    { id: 'why', name: 'The one who kept asking why', tag: 'Kept asking why' } ] },
  { ask: 'The door wants something again. You could swear it’s getting better at picking.', sub: 'Who stays?', opts: [
    { id: 'call', name: 'The one who called home every Sunday', tag: 'Called home' },
    { id: 'sorry', name: 'The one who said sorry first', tag: 'Said sorry first' },
    { id: 'idle', name: 'The one who could do nothing all afternoon', tag: 'Did nothing, beautifully' } ] },
  { ask: 'Last door. You can see morning around the edges. It only wants one more.', sub: 'Who won’t you need out there?', opts: [
    { id: 'cry', name: 'The one who still cried at things', tag: 'Still cries at things' },
    { id: 'no', name: 'The one who could say no', tag: 'Could say no' },
    { id: 'came', name: 'The one who remembered why you came', tag: 'Remembers why' } ] },
];
export const TOLL_REPLY = {
  draw: 'You won’t miss it for years. Then you’ll be on hold with someone, holding a pen.', dark: 'Useful one, that. I’d have kept it.', why: 'Good. It slows people down.',
  call: 'They’ll understand. They always say they understand.', sorry: 'You’ll win more arguments now.', idle: 'You’ll get so much done.',
  cry: 'It gets quieter without that one. You’ll see.', no: 'Everyone is going to like you so much.', came: 'You don’t need it to walk. I checked.',
};
export const ROOMS = [
  { open: [[V, 'Hello? Oh, good. You’re up.'], [V, 'Don’t mind the house. It’s only a house. The way out is up, one door at a time.'], [V, 'Go on. Walk to the bright one.']],
    hints: ['Swipe to walk, or use the arrow keys.', 'The lit doorway at the top is the way out. Go around the walls.'] },
  { open: [[V, 'Ah. This one is shut unless somebody stands on that star.'], [V, 'And you’re the only somebody in there. So: go and stand on it. Then ring the bell.']],
    bell: [[V, 'There. See them? That’s you, a minute ago. They’ll do everything you did.'], [V, 'They’ll hold the door. You go.']],
    win: [[V, 'Lovely. Next one.']],
    hints: ['Stand on the star plate, then ring the bell. Time starts over, and the old you does it all again.', 'With your old self on the star, the door stays open. Walk through it.'] },
  { open: [[V, 'Three of you for this one. You can count what’s left by the coats under the room.'], [V, 'I know it feels odd. It stops feeling odd.']],
    win: [[V, 'You didn’t look back. That’s good. That’s efficient.']],
    hints: ['Work backwards. The exit needs the star. The star is behind the circle door. So who opens the circle door?', 'First self: circle plate. Second self: through the door to the star. Third self: out.'] },
  { open: [[V, 'Only two of you fit in here, and I count three jobs.'], [V, 'So somebody has to do one thing, wait a while, and then do another. You’ve met people like that.'], [V, 'The hourglass is for waiting.']],
    hints: ['One self can stand on the circle just long enough, then walk away and do something else.', 'First self: stand on the circle for about eight waits, then go and stand on the star. Second self: hurry through the circle doors while they’re open.'] },
  { open: [[V, 'I used to time myself in this one.'], [V, 'What? Oh. Somebody told me about it, I mean. Never mind.'], [V, 'Circle, triangle, star. In that order, I’d think.']],
    win: [[V, 'That’s the first floor. You left a few of you in there. They don’t mind.'], [V, 'I’m fairly sure they don’t mind.']],
    hints: ['One self does three jobs in a row: circle, triangle, star. The other one just keeps walking.', 'First self: about six waits on the circle, then about eight on the triangle, then stand on the star.'] },

  { open: [[V, 'New trick. You see the old selves, in the strip under the room? Tap one.'], [V, 'You can go back and be someone you used to be. Do it a bit better this time.'], [V, 'While you’re them, hold the footsteps button to do what they did. Or don’t.']],
    win: [[V, 'Did you hear them knocking? That was you. You did open it, in the end.']],
    hints: ['One self stands on the triangle and lets the other one through. But the one on the triangle also has to leave, so be them last.', 'First self: walk to the triangle door and knock. Ring the bell. Second self: stand on the triangle. Then tap the first self, go through the open door and down to the star. Tap the second self again and leave.'] },
  { open: [[V, 'Do you ever hear something behind you, in there? A sort of shuffling?'], [V, 'No reason. It’s an old house.']],
    hints: ['The one who opens the circle doors is the one who leaves. The other one is the one who gets let in.', 'Self A goes down to the circle at the bottom left and waits there. Self B goes through both circle doors to the star. Then A walks all the way back up.'] },
  { open: [[V, 'Two stars. Two of you, standing there for as long as it takes.'], [V, 'What do they do when we’ve gone? You know, I’ve never been asked that before.'], [V, 'They hold the door. That’s what they’re for.']],
    hints: ['Both stars must be held at once at the end, so the third self is the one who leaves. All three need the circle to be held at some point.', 'One self holds the circle while the other two go up through the doors. One of those stops on the star in the middle. The circle holder walks back down to the other star.'] },
  { open: [[V, 'Two squares side by side. A door that needs two hands.'], [V, 'I had somebody on the line too, you know. When it was my turn. Such a kind voice.']],
    hints: ['The square door wants both square plates held at the same time.', 'Two selves hold the squares until the third is through the square door. Then one of them can walk down to the star.'] },
  { open: [[V, 'This one is all manners. After you. No, after you.'], [V, 'Can I ask you something? When you got through the last one, was there anything on the other side of the door?'], [V, 'No? No, I didn’t look either.']],
    win: [[V, 'One floor left.']],
    hints: ['You each hold a door for the other, again and again. Work out just the next swap, then go back and be the other one.', 'Start: one self on the circle lets the other into the middle. Then keep trading. Nobody ever needs to hold a plate for long.'] },

  { open: [[V, 'Careful. These boards hold until you step off them. Then they don’t.'], [V, 'So only one of you gets across. Unless you’re very, very friendly about it.']],
    win: [[V, 'Oh, that was sweet. You went over holding your own hand.']],
    hints: ['The board breaks when the last person steps off it. Two people can be on it at the same time.', 'Walk in step. Copy your first self’s opening moves exactly, and cross at the same moment.'] },
  { open: [[V, 'I can hear birds on my end. It’s nice out. I should be happier about it.'], [V, 'Keep going. You’re so close.']],
    hints: ['Two of you have to cross the board, so cross it in step.', 'One of you crosses to the triangle and lets the other through to the circle. The circle lets the first one down to the star. The third just waits, then leaves.'] },
  { open: [[V, 'I won’t lie to you, this one’s horrible. I was in here for days.'], [V, 'Take one swap at a time. You’re allowed to be stuck. I’ll stay on the line.']],
    win: [[V, 'You did it. You did it! I had to have it explained to me.']],
    hints: ['Four plates, two of you. Every time one of you is stuck behind a door, ask which plate the other one can reach right now.', 'Send one self left early. The square is on the far left and the triangle on the far right, so each of you ends up opening the door for the other side.'] },
  { open: [[V, 'That’s the front door. The real one.'], [V, 'Two of you hold it, one of you goes. You know how this works by now.'], [V, 'When you’re out, somebody might ring you. You don’t have to pick up. I did, but you don’t have to.']],
    hints: ['One self can hold the circle, then the triangle, once it isn’t needed any more. One self holds the star. One leaves.', 'The star is behind the circle door on the right. The triangle opens the top. Nobody but the last self needs to pass the triangle door.'] },

  { stay: [[null, 'The door is still open.'], [null, 'You’re still standing on the plate.'], [null, 'That was your turn to hold it.']],
    after: [[null, 'It shut.'], [null, 'You can hear them on the other side, for a while. They sound happy.'], [null, 'Then the floor gets tired of you.']] },
  { open: [[2, 'You as well?'], [1, 'Me as well. I’ve been here since the second floor. You were in a hurry.'], [2, 'There’s no bell down here.'], [1, 'No. Down here we’re just all here at once. Move, and I move.']],
    line: 1, hints: ['You both move together. Walls stop one of you and not the other. That’s how you change the space between you.', 'Everybody has to be standing on a light at the same moment.'] },
  { open: [], line: 1, hints: ['One of you has to be on the circle while the other steps through the door.', 'Get someone to the bottom left first, then use the walls to bring the other one to a door.'] },
  { open: [[0, 'You’re big.'], [2, 'You’re the first one. You’re from the very first floor.'], [0, 'You said you’d be right back.']],
    line: 1, hints: ['Three of you now, and you block each other. Use each other as walls.', 'The small one needs to come straight down. Park the other two so they’re out of the way.'] },
  { open: [[0, 'I’m going to face you while we walk. So I can see if you go anywhere.'], [1, 'Then your left is our right.'], [0, 'That’s your problem.']],
    line: 1, hints: ['The small one goes left when you go right. Up and down are the same for everybody.', 'The boards still break. Cross each one only when you mean it.'] },
  { open: [], line: 1, hints: ['Press up against a wall to stay put while the small one moves.', 'Somebody has to be on the circle when somebody else reaches the door. Sort out the bottom first.'] },
  { open: [[2, 'Listen. Up there. Is that ringing?'], [1, 'It’s not ringing. It’s waiting for somebody to dial.']],
    line: 1, hints: ['Both circle doors open together. Think about who is standing next to one when it happens.', 'Use walls to hold two of you still while the third one moves. Undo is free.'] },

  { open: [[2, 'The last door. And the plate for it is on our side.'], [1, 'So two of us could go. If one of us stays and holds it.'], [0, 'Which one?'], [2, 'No. That’s how it was done to us. Get to the telephone.']],
    hints: ['Nobody has to leave yet. You need one of you at the telephone.', 'Two circles, one door. Two of you hold it, and the third walks up to the phone.'] },
  { open: [], hints: ['There isn’t a puzzle here. There’s a door behind you, and there’s everything else.', 'Look at what’s next to the door.'] },
];
// What each self says as you go through Under: one line per room, in the order they turn up.
export const SELF = {
  draw: { 17: 'I did the walls down here. Did you see? There’s one of you. I guessed the hair.', 20: 'I’ve got a whole ceiling saved for when somebody asks.', end: 'Nobody told me what it was for. I just liked it. Are we allowed to just like it?', out: 'has already drawn on the door' },
  dark: { 17: 'It’s not that dark. You get used to it. I wasn’t scared until you left.', 20: 'You can hold my hand if you want. I don’t need it. It’s for you.', end: 'I’ll go first. I don’t mind going first. I never did.', out: 'goes first, and doesn’t look down' },
  why: { 17: 'Why did you leave me? Why me? Why not somebody taller?', 20: 'Why does the door only open from in here? Did anyone check? Did anyone ever check?', end: 'I asked who decided somebody has to stay. Nobody could tell me.', out: 'wants to know how the door works' },
  call: { 16: 'I kept wanting to ring them. Just to say it’s nothing, I only rang.', 19: 'It was four minutes, usually. That’s all it ever took. Four minutes.', end: 'I’ll do the dialling. I still know every number.', out: 'is asking if there’s a phone' },
  sorry: { 16: 'I’m sorry you’re down here. See? It costs nothing. You acted like it was rent.', 19: 'I’m not cross. I practised being cross, for when you came. Then you came.', end: 'Somebody has to say it first. I don’t mind. It was always the good job.', out: 'says sorry to the door for all the knocking' },
  idle: { 16: 'I had a very nice time, actually. I looked at a wall. You should see your face.', 19: 'You keep trying to win this room. You could also just be in it.', end: 'You were going to come back for me when things calmed down. I believed you, is the funny part.', out: 'sits down on the grass immediately' },
  cry: { 15: 'I’m all right. I’m only crying. They’re two separate things.', 18: 'You all think it’s sad down here. It’s just the first time anyone’s stood next to me.', end: 'When they pick up, let me be the one they hear.', out: 'is crying, and is fine' },
  no: { 15: 'I’d have told you not to go. That’s why you left me, isn’t it?', 18: 'I said no to the voice, once. It went very quiet. I don’t think anyone had tried it.', end: 'No. One of us stays, that’s the deal, and I say no to the deal.', out: 'said no to staying behind' },
  came: { 15: 'There was a reason we came in here. I’ve been keeping it warm for you.', 18: 'You’d forgotten there was a reason. You just liked opening doors.', end: 'We came in here to get someone out. That was the whole reason. We just lost count of who.', out: 'remembers this. This is what it was for' },
};
export const FAKE_END = ['You got out.', 'It’s morning. The grass is wet. Behind you, a door clicks shut.', 'It sounds exactly like every other door.'];
export const CALL = {
  start: [[null, 'It rings for a long time.'], ['w', 'Hello?'], [null, 'You know that voice. It’s yours. It’s the one who got out.'], ['w', 'Hello? If you’re in the house, don’t worry. The way out is up. I’ll stay on the line and tell you where to...'], [2, 'It’s us.'], ['w', '...'], ['w', 'I thought you’d stop. When I left. I thought you just stopped.'], [0, 'No.']],
  ask: 'What do you say to yourself?',
  opts: [
    { t: 'Come back in and take a turn.', r: [['w', 'And then I’m in there, and one of you is out here, picking up a phone. I’ve thought about it. It only goes round.'], ['w', 'Somebody rang me, you know. Told me where to stand. And somebody must have rung them.']] },
    { t: 'Just tell us how to get out.', r: [['w', 'Somebody holds it. The rest go. That’s all I know. That’s all anybody ever told me.'], [1, 'You never thought that was strange?'], ['w', 'I was out. I tried not to think about it.']] },
    { t: 'When you left, did you look back?', ok: 1, r: [['w', 'No.'], ['w', 'I just walked. You don’t look at a door once you’re through it.'], [0, 'Well, go and look at it now.']] },
  ],
};
export const OUTSIDE = [[null, 'You are the one who got out. The phone is still warm in your hand.'], [null, 'The path runs down to the morning.']];
export const WALK_ON = ['You kept walking.', 'Nobody blamed you. It was a lovely morning, and you’d earned it.', 'That night the phone rang. It was somebody new. They sounded frightened. You told them the way out was up.', 'You were very kind about it.'];
export const HOLD = [[null, 'There’s a plate on this side, too.'], [null, 'There was always a plate on this side. It was next to every single door.'], [null, 'Nobody stays long enough to see it.'], [0, 'It’s open! IT’S OPEN! Who’s holding it?'], ['w', 'I am.']];
export const STREAM = ['The small one', 'The second one', 'The last one'];
export const CLOSING = ['Every room you ever got out of, somebody was standing on the plate.', 'Usually it was you. Someone a bit younger, who did the hard part and didn’t get to see how it turned out.', 'You could go back and tell them.'];
