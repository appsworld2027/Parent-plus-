// Chess pack v1 (not physical). AI-drafted 14 Dec 2026, not separately approved. Plain-language board games for children;
// no named players, no outcome promises; friendly practice games only.
import type { AnyPack } from './manifests';
import { PACK_MANIFESTS } from './manifests';
import { activity, stage, template } from './build';
import { course, lesson, withVersions, type CourseExtras, CHILD, MIDDLE, OLDER, SCHOOL, YOUNG as LITTLE } from './lesson';

const A = ['6-8', '9-12', '13+'] as ('6-8' | '9-12' | '13+')[];
const YOUNG = ['3-5', '6-8'] as ('3-5' | '6-8')[];
const BOARD = ['chess board and pieces'];

const base: AnyPack = {
  ...PACK_MANIFESTS.chess, version: 2,
  theme: { accent: 'sky', mood: ['Thoughtful', 'Sky', 'Strategic'] },
  avatarProps: ['knight', 'board', 'clock', 'pawn'],
  copy: {
    headlines: [['Think first.', 'Then move.'], ['One move at a time.', 'A plan takes shape.'], ['Small pieces.', 'Big ideas.']],
    roadmapTitle: 'A month of clever moves awaits.', monthTheme: 'thinking ahead',
  },
  sessionTemplates: [...withVersions([
    template({ id: 'ch-pieces-moves', title: 'How the pieces move', objective: 'Move each piece correctly and say how it moves.', ageBands: [...YOUNG, '9-12', '13+'], equipment: BOARD,
      stages: [stage('warmup', 'Piece parade', 1, 'Children name each piece as the coach holds it up.'),
        stage('main', 'One piece at a time', 3, 'Teach two pieces a class on an empty board. Rook: straight, any distance. Bishop: slanting, any distance. Queen: both. King: one step any way.', 'Knight: two squares straight and one to the side; only the knight jumps. Pawn: one step forward, two from its start square; it captures one step slanting forward.', 'Coach checks each child\'s moves.', 'Under six, use only large pieces. The coach counts them out and back in.'),
        stage('explore', 'Mini game', 2, 'Play a small game with only pawns and one other piece.'),
        stage('close', 'Quick quiz', 1, 'Coach asks how a piece moves; children show it on the board.')],
      materials: ['chess board', 'large pieces, never a small travel set for children under six; the coach counts them back into the box'], observe: ['rule knowledge', 'focus', 'patience'] }),
    template({ id: 'ch-checkmate-basics', title: 'Checkmate basics', objective: 'Recognise check and checkmate in simple positions.', ageBands: A, equipment: BOARD,
      stages: [stage('warmup', 'Check or not', 1, 'Coach shows positions; children say check or not check.'),
        stage('main', 'Ways out of check', 3, 'Check: the king is attacked. Checkmate: he is attacked and has no way out. Stalemate: he is not attacked, but his side has no move at all, and the game is a draw.', 'Ways out. White: king g1, rook e1. Black: king e8, bishop b4, Black to move. Move the king, block with the bishop on e7, or take the rook.'),
        stage('explore', 'Find the mate', 2, 'Mate in one: white king g6, rook a1; black king h8. The rook goes to a8. Next: white king g1, rook e1; black king g8, pawns f7, g7, h7. The rook goes to e8.', 'Look at a stalemate: white king f7, queen g6; black king h8, Black to move.'),
        stage('close', 'Share a finding', 1, 'Children show one puzzle they solved and why it worked.')],
      materials: ['chess boards', 'puzzle cards'], observe: ['calculation', 'pattern spotting', 'explaining reasons'] }),
    template({ id: 'ch-opening-ideas', title: 'Good starting ideas', objective: 'Use simple starting ideas: control the centre, bring out pieces, keep the king safe.', ageBands: A, equipment: BOARD,
      stages: [stage('warmup', 'Centre squares', 1, 'Children find and touch the four centre squares.'),
        stage('main', 'Three starting ideas', 3, 'Coach shows the three ideas on the demo board.', 'Play together: 1 e4 e5, 2 Nf3 Nc6, 3 Bc4 Bc5, 4 White castles. Say after each move which idea it serves.'),
        stage('explore', 'Practice starts', 2, 'Play the first ten moves of a game in pairs, then stop and check the ideas.'),
        stage('close', 'What worked', 1, 'Each pair shares one idea they used.')],
      materials: ['chess boards', 'demo board'], observe: ['planning', 'rule knowledge', 'focus'] }),
    template({ id: 'ch-tactical-patterns', title: 'Tactical patterns', objective: 'Spot simple patterns such as a fork, a pin and a piece left unguarded.', ageBands: A, levels: ['beginner', 'intermediate'], equipment: BOARD,
      stages: [stage('warmup', 'Spot the loose piece', 1, 'Coach sets up a position; children point to any piece that has no guard.'),
        stage('main', 'Meet the pattern', 3, 'Fork. White: king g1, knight b5. Black: king e8, rook a8. The knight goes to c7: check, and the rook is attacked too. The king must move, then the knight takes the rook.', 'Children set up the same idea on their own boards and try it.'),
        stage('explore', 'Pattern puzzles', 2, 'Pin. White: king g1, rook d1. Black: king e8, knight e5. The rook goes to e1 and the knight may not move.', 'Skewer. White: king g1, rook a1. Black: king e5, queen e8. The rook goes to e1 with check: the king moves and the queen is lost.'),
        stage('close', 'Explain one idea', 1, 'Each child explains one pattern in their own words.')],
      materials: ['chess boards', 'printed puzzle sheets', 'demo board'], observe: ['pattern spotting', 'focus', 'explaining reasons'] }),
    template({ id: 'ch-endgame-basics', title: 'Simple endings', objective: 'Practise simple endings with few pieces left on the board.', ageBands: ['9-12', '13+'], levels: ['beginner', 'intermediate'], equipment: BOARD,
      stages: [stage('warmup', 'Count the pieces', 1, 'Children count pieces in a position and say which side has more.'),
        stage('main', 'King and queen ending', 3, 'One: put the queen a knight’s jump from the lone king and follow him the same way each move, until he is on the edge.', 'Two: stop the queen, leaving him at least two squares to step between. Three: bring your king close, then give mate next to him, guarded by your king.', 'Before each move ask: can he still move? If not, and he is not in check, it is a draw.'),
        stage('explore', 'Try it in pairs', 2, 'One child plays the two pieces, the partner plays the lone king; then switch.'),
        stage('close', 'Tips round', 1, 'Each child shares one tip from the ending.')],
      materials: ['chess boards', 'pieces'], observe: ['calculation', 'patience', 'planning'] }),
    template({ id: 'ch-play-and-review', title: 'Play and review', objective: 'Play a friendly game and look back at one key moment.', ageBands: A, equipment: BOARD,
      stages: [stage('warmup', 'Puzzle of the day', 1, 'One short puzzle on the demo board to start thinking.'),
        stage('main', 'Friendly game', 3, 'Children play a practice game, writing or marking key moments.'),
        stage('explore', 'Look back', 2, 'Coach helps each pair find one moment where a different move was possible.'),
        stage('close', 'Shake hands and share', 1, 'Children shake hands and share one thing they noticed.')],
      materials: ['chess boards', 'move sheets or notebooks'], observe: ['sportsmanship', 'planning', 'focus'] }),
  ], {
    'ch-tactical-patterns': ['Use only knights and unguarded pieces.', 'Find the pattern when it is one move away.'],
    'ch-pieces-moves': ['Work with one piece for the whole class.', 'Name every square a knight can reach.'],
    'ch-checkmate-basics': ['Use only a king and rook against a lone king.', 'Solve one puzzle that takes two moves.'],
    'ch-opening-ideas': ['Practise only the first four moves.', 'Say why each of your first six moves helps.'],
    'ch-endgame-basics': ['Start with the lone king already near the edge.', 'Do it with a king and rook.'],
    'ch-play-and-review': ['Play for ten minutes, then stop and talk.', 'Write the moves and find two key moments.'],
  }),
    lesson('ch-meet-board', 'Meet the chess board', 'Know rows, columns and slanting lines, and set the board the right way.', LITTLE, {
      warm: ['Big board walk', 'Mark a small grid on the floor with chalk. Walk along a row, up a column and across the slant.'],
      main: ['Light on the right', 'Turn the board so that each player has a light square in the right-hand corner.', 'Run a finger along a row, a column and a slant and name each.', 'Put a toy on a square. How many steps to the edge?'],
      practise: ['Home for the pieces', 'Sort the pieces: pawns in front, big ones behind. Place the rooks in the corners.'],
      close: ['Tidy army', 'Put the pieces to bed in the box and count them.'],
      easier: 'Sort only light and dark pieces.', harder: 'Set the whole back row alone: the queen starts on her own colour.',
    }, ['a board with large pieces', 'chalk', 'a palm-sized toy'], ['focus', 'patience'], ['beginner'], ['chess board and pieces']),
    lesson('ch-rook-bishop', 'Straight roads, slanting roads', 'Move the rook and the bishop and see what blocks them.', LITTLE, {
      warm: ['Cars on roads', 'Drive a finger straight like a rook, then on a slant like a bishop.'],
      main: ['Clear the road', 'Put a rook on the board and drive it along its row. Place a pawn in the way: it must stop.', 'Do the same with a bishop. It never leaves its colour.', 'To capture, land on the piece and lift it off.'],
      practise: ['Collect the pawns', 'Scatter four pawns. Capture them with a rook, one move at a time.'],
      close: ['Which road?', 'Point to a square. Can the rook, the bishop, both or neither get there in one move?'],
      easier: 'Use only the rook.', harder: 'Collect the pawns with a bishop: which ones can it never reach?',
    }, ['a board with large pieces'], ['focus', 'pattern spotting'], ['beginner'], ['chess board and pieces']),
    lesson('ch-king-guard', 'Look after the king', 'Move the king one step and keep him out of danger.', LITTLE, {
      warm: ['One small step', 'Be a king: take one careful step in any direction. Now be a queen: glide as far as you like.'],
      main: ['Is he safe?', 'Put a rook on the board and a king in its road. Say "check".', 'Find a safe square one step away.', 'Try it again with a friend piece standing in between as a shield.'],
      practise: ['Cross the river', 'Put the coach’s rook on a5 and a friend pawn on d5. Walk the king from e1 to the far row; the coach’s pieces stay still. The pawn is his shield.'],
      close: ['Handshake', 'Shake hands and say "good game", as players do.'],
      easier: 'Mark the dangerous squares with paper.', harder: 'Add a second rook on h6 and a friend pawn on f6.',
    }, ['a board with large pieces', 'paper markers'], ['planning', 'patience'], ['beginner'], ['chess board and pieces']),
    lesson('ch-special-moves', 'Values and special moves', 'Know what pieces are worth, how a pawn is promoted and how to castle.', A, {
      warm: ['Worth more', 'Hold up two pieces. Which is usually worth more: a rook or a knight?'],
      main: ['Three things to know', 'Values help you trade: pawn 1, knight 3, bishop 3, rook 5, queen 9. The king has no price.', 'Promotion: a pawn that reaches the far side becomes a queen, or a rook, bishop or knight.', 'Castling: the king moves two squares towards a rook and the rook jumps to his other side.', 'Allowed only if neither has moved, nothing stands between, and the king is not in check and does not cross or land on an attacked square.', 'From nine years: a pawn that has just moved two squares and now stands beside an enemy pawn may be taken as if it had moved only one, on the very next move. This is called en passant.'],
      practise: ['Try each one', 'Walk a pawn to the far side. Castle on both sides. Then play ten moves and castle as soon as you can.'],
      close: ['True or false', '"A king in check may castle." False: he may not.'],
      easier: 'Leave castling for the next class.', harder: 'Find a position where a knight is a better choice than a queen.',
    }, ['chess boards'], ['rule knowledge', 'planning'], ['beginner'], ['chess board and pieces']),
    lesson('ch-pin-skewer', 'Pins and skewers', 'Use a line piece to attack two pieces standing in a row.', OLDER, {
      warm: ['Two in a line', 'Look at a position. Find any two pieces on the same row, column or slant.'],
      main: ['Front and back', 'Pin: the piece in front cannot move without exposing a bigger one behind it.', 'Skewer: the bigger piece is in front. It moves away and the one behind is lost.', 'Pin. White: king g1, rook e1. Black: king e8, knight e5. Skewer. White: king g1, rook e1. Black: king e5, queen e8, Black to move.', 'Play both sides of each.'],
      practise: ['Sort the puzzles', 'Look at both again and at this one: white king g1, rook e1; black king g8, knight e5. Neither! Say why, then make three of your own.'],
      close: ['Way out', 'Show one way to escape a pin: block, move the piece behind, or chase the attacker.'],
      easier: 'Use only rooks and kings.', harder: 'Find a pin two moves ahead.',
    }, ['chess boards', 'puzzle cards'], ['pattern spotting', 'calculation'], ['intermediate'], ['chess board and pieces']),
    lesson('ch-make-plan', 'Make a plan', 'Look at a quiet position and choose a plan from what you see.', OLDER, {
      warm: ['Worst piece', 'Point to the piece that is doing the least.'],
      main: ['Four questions', 'Is either king in danger? What can be captured? Which piece is badly placed? Where is an open line?', 'Answer the four questions for one position and write down a plan in one sentence.', 'Play it out for six moves each.'],
      practise: ['Swap sides', 'Turn the board around. What plan would you choose for the other side?'],
      close: ['Plan and truth', 'Did the plan last? Say what made you change it.'],
      easier: 'Answer only the first two questions.', harder: 'Compare two plans and choose without moving a piece.',
    }, ['chess boards', 'notebook'], ['planning', 'calculation', 'patience'], ['intermediate'], ['chess board and pieces']),
  ],
  activities: [
    activity('ch-a-best-move', 'Find the best move', 10, 'Compare options before choosing a move.', ['Set up a position on the demo board.'], ['Children list two or three possible moves.', 'Together, check what each move allows, then choose one and explain why.'], 'Offer two moves to choose from.', 'Ask what the other side would reply to each move.', A, BOARD),
    activity('ch-a-loose-pieces', 'Loose piece hunt', 5, 'Notice pieces that have no guard.', ['Set up a busy position.'], ['Look at one side only. Touch each piece and ask: "Who guards you?"', 'Name every piece that nobody guards.', 'Make one move that protects a loose piece, or that attacks one.'], 'Coach points to the area to look in.', 'Find loose pieces for both sides.', A, BOARD),
    activity('ch-a-knight-tour', 'Knight hop', 10, 'Move the knight with confidence.', ['Mark four squares with large, flat paper stars. No coins or small counters. The coach counts everything back in.'], ['Say the knight’s move aloud: "two and one".', 'Hop to each marked square and take the paper away.', 'Count the hops. Can you do it with fewer?'], 'Use only two paper stars.', 'Collect all four in the fewest hops. Then put a pawn on one square: the knight may not land there.', [...YOUNG, '9-12'], ['chess board and pieces', 'large paper stars']),
    activity('ch-a-pawn-race', 'Pawn race', 10, 'Learn pawn moves and simple planning.', ['Under six, use large pieces, which the coach counts back in.', 'Set up only the pawns, eight each.'], ['A pawn steps forward one square, or two from its start square. It captures one square slanting forward.', 'Take turns. Look before you step: a pawn of the other side can take you if you stand one square slanting in front of it.', 'The first pawn on the far row ends the race. In a full game that pawn becomes a queen, rook, bishop or knight.'], 'Use four pawns each.', 'Add a king for each side. From nine years add one more rule: a pawn that has just moved two squares and stands beside an enemy pawn may be taken as if it had moved one, on the very next move only.', [...YOUNG, '9-12'], BOARD),
    activity('ch-a-check-spot', 'Check or not', 5, 'Recognise check quickly.', ['Prepare position cards.'], ['Look for the king first.', 'Follow each attacking piece’s road to him. Say "check" or "not check".', 'Put a finger on the piece that gives the check.'], 'Use positions with only three pieces.', 'Children also say how to get out of check.', A, ['position cards']),
    activity('ch-a-mate-in-one', 'Mate in one', 10, 'Find a checkmate in one move.', ['Prepare simple puzzle cards.'], ['Set up the puzzle and say whose move it is.', 'List every move that gives check.', 'Try each one: can the king step away, can something block, can the piece be taken? If not, it is mate.'], 'Coach names the piece to move.', 'Solve without moving the pieces, only by looking.', A, ['chess board and pieces', 'puzzle cards']),
    activity('ch-a-fork-finder', 'Fork finder', 10, 'Spot a move that attacks two pieces at once.', ['Set up fork puzzles.'], ['Find two pieces of the other side that stand apart.', 'Look for one square from which your piece attacks both.', 'Check that your piece is safe there, then play it.'], 'Use only knight forks.', 'Find a fork for any piece.', A, ['chess board and pieces', 'puzzle cards']),
    activity('ch-a-guess-move', 'Guess the next move', 10, 'Think about the other player\'s plan.', ['Coach plays out a short practice game on the demo board.'], ['Stop the game and ask: "What does this side want?"', 'Write or say your move and one reason.', 'Show the move that was played. Different does not mean wrong: compare the reasons.'], 'Give three choices.', 'Guess the next two moves.', A, ['demo board']),
    activity('ch-a-capture-game', 'Capture game', 10, 'Practise captures and trades.', ['Under six, use large pieces, which the coach counts back in.', 'Two rooks, two bishops and four pawns each. No kings.'], ['Take turns and move by the usual rules.', 'Before each move ask: "Can it be captured there?"', 'The game ends when one side has no pieces left. Swap colours and play again.'], 'Use only rooks and pawns.', 'Count piece values before each trade.', [...YOUNG, '9-12'], BOARD),
    activity('ch-a-blindfold-square', 'Name the square', 5, 'Learn board coordinates.', ['A board with letters and numbers on the edges.'], ['Read the letters along the bottom and the numbers up the side.', 'The coach says "e4". Go along to e, then up to 4, and touch it.', 'Now the child names squares and the coach touches them.'], 'Use only the bottom two rows.', 'Children name a square the coach points to.', A, BOARD),
    activity('ch-a-king-safety', 'Keep the king safe', 10, 'Notice danger around the king.', ['Set up positions with an open king.'], ['Find every open road that leads to the king.', 'Try three helpers: a pawn in front, a piece beside him, or castling.', 'Play the best one and check the roads again.'], 'Coach shows where the danger comes from.', 'Find two different safety moves and compare them.', A, BOARD),
    activity('ch-a-story-board', 'Piece stories', 5, 'Remember how pieces move through a short story.', ['Pieces laid out on the table.'], ['Hold up a piece and tell its story: "The bishop slides on ice and never changes colour."', 'Children slide the piece and act it with their feet on the floor.', 'Point to a square and ask: "Can our friend get there?"'], 'One piece per class.', 'Children invent the story for a piece.', YOUNG, BOARD),
    activity('ch-a-setup-race', 'Set the board', 5, 'Place every piece correctly.', ['A mixed heap of pieces. Under six, use large pieces, which the coach counts back in.'], ['Check the corner: light on the right.', 'Rooks, knights, bishops, then the queen on her own colour and the king beside her.', 'Pawns in front. Check it together.'], 'Set only one side.', 'Set it up looking at the board from the other side.', CHILD, ['chess board and pieces']),
    activity('ch-a-feel-piece', 'Piece in a bag', 5, 'Know pieces by touch.', ['One of each large piece in a cloth bag.'], ['Feel a piece without looking and name it.', 'Take it out and show how it moves.'], 'Use the knight, the rook and a pawn.', 'Say where it stands at the start.', LITTLE, ['chess pieces', 'cloth bag']),
    activity('ch-a-traffic', 'Red light, green light', 5, 'See when a road is blocked.', ['A board, one rook and five pawns.'], ['The coach places pawns and points to a square.', 'Say "green" if the rook can get there and "red" if something is in the way.'], 'Use two pawns.', 'Do it with a queen.', LITTLE, ['chess board and pieces']),
    activity('ch-a-value-shop', 'Fair trade shop', 5, 'Compare the worth of pieces.', ['Usual values: pawn 1, knight 3, bishop 3, rook 5, queen 9.'], ['Offer a trade: "My rook for your bishop and pawn?" The rook is 5, the others 3 and 1 make 4: say no.', 'Add it up and say yes or no, with a reason.'], 'Trade only pawns and knights.', 'Give a reason to accept a trade that looks bad.', MIDDLE, ['chess board and pieces']),
    activity('ch-a-write-moves', 'Write it down', 10, 'Record moves.', ['A board with letters and numbers, and a sheet.'], ['Name the square a piece goes to: a knight to f3 is Nf3, a pawn to e4 is e4.', 'Play five moves each and write them. A capture gets an x, as in Nxe5. A check gets a plus. Castling is O-O.', 'Swap sheets and replay the game.'], 'Write only pawn moves.', 'Replay it from the sheet without a mistake.', SCHOOL, ['chess board and pieces', 'pencil and paper']),
    activity('ch-a-three-checks', 'Check, capture, threat', 5, 'Look at strong moves first.', ['One position on the demo board.'], ['List every check, then every capture, then every threat.', 'Only then choose a move.', 'Did the list show something you had missed?'], 'List only the checks.', 'Do it for the other side too.', SCHOOL, ['demo board']),
    activity('ch-a-king-walk', 'King to the corner', 10, 'Use the king in an ending.', ['White: king d5, pawn d4. Black: king d7.'], ['Walk your king in front of the pawn, not behind it.', 'Try to bring the pawn to the far side.', 'If Black must move first, White can win. If White must move first, Black can draw by keeping the kings face to face. Try both.'], 'The lone king stays still.', 'Find a position where the lone king can hold the draw.', OLDER, ['chess board and pieces']),
    activity('ch-a-castle', 'Castle or not', 5, 'Know when castling is allowed.', ['Five positions with king and rook.'], ['The move: the king goes two squares towards the rook, and the rook jumps to the square on his other side.', 'Allowed only if neither has moved, nothing stands between, and the king is not in check and does not cross or land on an attacked square.', 'Say yes or no and show it.'], 'Use positions with one clear reason.', 'Make a tricky position for someone else.', SCHOOL, ['chess board and pieces']),
  ],
  roadmaps: [
    { id: 'ch-month-1', title: 'Thinking ahead', ageBands: A, weeks: [
      { theme: 'Board, rook, bishop and queen', templateIds: ['ch-pieces-moves'] }, { theme: 'King, knight and pawn', templateIds: ['ch-pieces-moves'] },
      { theme: 'Check, mate and castling', templateIds: ['ch-checkmate-basics', 'ch-special-moves'] }, { theme: 'Good starts and a friendly game', templateIds: ['ch-opening-ideas', 'ch-play-and-review'] }] },
    { id: 'ch-month-2', title: 'My first chess month', ageBands: LITTLE, weeks: [
      { theme: 'Meet the board', templateIds: ['ch-meet-board'] }, { theme: 'Straight and slanting roads', templateIds: ['ch-rook-bishop'] },
      { theme: 'How the others move', templateIds: ['ch-pieces-moves'] }, { theme: 'Look after the king', templateIds: ['ch-king-guard'] }] },
    { id: 'ch-month-3', title: 'Plans and patterns', ageBands: OLDER, levels: ['intermediate'], weeks: [
      { theme: 'Pins and skewers', templateIds: ['ch-pin-skewer', 'ch-tactical-patterns'] }, { theme: 'Good starts', templateIds: ['ch-opening-ideas'] },
      { theme: 'Make a plan', templateIds: ['ch-make-plan'] }, { theme: 'Endings and review', templateIds: ['ch-endgame-basics', 'ch-play-and-review'] }] },
  ],
  observationDimensions: ['focus', 'pattern spotting', 'planning', 'calculation', 'patience', 'sportsmanship'],
  faqDefaults: { learn: 'How the pieces move, simple patterns, planning a few moves ahead and playing fairly, at each child\'s own pace.', bring: 'A notebook and pencil. Ask the coach whether to bring a board and pieces.' },
  opportunities: {
    weekend: ['Puzzle-solving workshop', 'Parent-child chess afternoon'], oneToOne: 'Individual game review session',
    short: ['Two-week holiday chess camp', 'Four-week tactics programme'],
    seasonal: [{ months: [4, 5], idea: 'Summer chess camp' }, { months: [12, 1], idea: 'Winter holiday puzzle club' }],
    advanced: 'Intermediate tactics and endings programme', onlineAllowed: true, complementary: ['Maths puzzles', 'Storytelling and reasoning'],
  },
  welcomeKit: { bring: ['Notebook', 'Pencil', 'Water bottle'], howClassesRun: 'Every class starts with a short puzzle, teaches one idea on the demo board, lets children practise in pairs and ends with sharing.' },
  review: { reviewer: 'AI-drafted; pending subject-expert review', date: '2026-12-14', safetyChecked: true },
};
const extras: CourseExtras = {
  feedbackWords: {
    focus: ['Looks at the whole board', 'Stays with the game to the end', 'Next: sit on your hands before moving'],
    'pattern spotting': ['Finds unguarded pieces', 'Recognises a fork', 'Next: check for forks on every move'],
    planning: ['Has a reason for each move', 'Brings all pieces into play', 'Next: ask what the other side wants'],
    calculation: ['Thinks two moves ahead', 'Counts before trading', 'Next: look at the reply too'],
    patience: ['Takes time on hard moves', 'Waits calmly for a turn', 'Next: use a little more time at the start'],
    sportsmanship: ['Shakes hands, win or lose', 'Congratulates the other player', 'Next: talk about one good move they made'],
  },
  parentQuestions: [
    { q: 'What age is right to start?', a: 'Many children enjoy moving the pieces and small games from about four or five. Full games come later.' },
    { q: 'My child cries after losing. What helps?', a: 'We play many short games so that one loss is small. At home, ask "Which move did you like?" before asking who won.' },
    { q: 'Are phone chess games useful?', a: 'Short puzzles can help. A real board and a real person teach patience and manners as well.' },
    { q: 'Do you prepare children for tournaments?', a: 'Ask the coach. A child who enjoys practice games can try a small friendly event first.' },
  ],
  tips: [
    ['Small games first', 'Pawn games and capture games teach moves without the weight of a full game.'],
    ['Ask, do not tell', '"What changed on the board?" teaches more than showing the right move.'],
    ['End with a handshake', 'Make it a rule for every game, also against you.'],
  ],
  growthIdeas: [
    ['Family chess evening', 'Children teach one rule to someone at home and play a small game.'],
    ['Puzzle of the week', 'Share one position in class each week and talk about it in the next.'],
    ['Park board', 'Set up a large board in a park or society garden for an hour.'],
  ],
  specialisationsOf: {
    tactics: ['ch-tactical-patterns', 'ch-pin-skewer', 'ch-a-fork-finder', 'ch-a-three-checks'], openings: ['ch-opening-ideas', 'ch-a-castle'], endgames: ['ch-endgame-basics', 'ch-a-king-walk'],
  },
};
export const chess = course('ch', base, extras);
