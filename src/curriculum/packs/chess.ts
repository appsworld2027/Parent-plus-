// Chess pack v1 (not physical). AI-drafted 14 Dec 2026, not separately approved. Plain-language board games for children;
// no named players, no outcome promises; friendly practice games only.
import type { AnyPack } from './manifests';
import { PACK_MANIFESTS } from './manifests';
import { activity, stage, template } from './build';

const A = ['6-8', '9-12', '13+'] as ('6-8' | '9-12' | '13+')[];
const YOUNG = ['3-5', '6-8'] as ('3-5' | '6-8')[];
const BOARD = ['chess board and pieces'];

export const chess: AnyPack = {
  ...PACK_MANIFESTS.chess, version: 1,
  theme: { accent: 'sky', mood: ['Thoughtful', 'Sky', 'Strategic'] },
  avatarProps: ['knight', 'board', 'clock', 'pawn'],
  copy: {
    headlines: [['Think first.', 'Then move.'], ['One move at a time.', 'A plan takes shape.'], ['Small pieces.', 'Big ideas.']],
    roadmapTitle: 'A month of clever moves awaits.', monthTheme: 'thinking ahead',
  },
  sessionTemplates: [
    template({ id: 'ch-tactical-patterns', title: 'Tactical patterns', objective: 'Spot simple patterns such as a fork, a pin and a piece left unguarded.', ageBands: A, levels: ['beginner', 'intermediate'], equipment: BOARD,
      stages: [stage('warmup', 'Spot the loose piece', 1, 'Coach sets up a position; children point to any piece that has no guard.'),
        stage('main', 'Meet the pattern', 3, 'Show a fork with a knight on the demo board.', 'Children set up the same idea on their own boards and try it.'),
        stage('explore', 'Pattern puzzles', 2, 'Solve three short puzzles that use the pattern, talking through each move.'),
        stage('close', 'Explain one idea', 1, 'Each child explains one pattern in their own words.')],
      materials: ['chess boards', 'printed puzzle sheets', 'demo board'], observe: ['pattern spotting', 'focus', 'explaining reasons'] }),
    template({ id: 'ch-pieces-moves', title: 'How the pieces move', objective: 'Move each piece correctly and say how it moves.', ageBands: [...YOUNG, '9-12'], equipment: BOARD,
      stages: [stage('warmup', 'Piece parade', 1, 'Children name each piece as the coach holds it up.'),
        stage('main', 'One piece at a time', 3, 'Practise the moves of one or two pieces on an empty board.', 'Coach checks each child\'s moves.'),
        stage('explore', 'Mini game', 2, 'Play a small game with only pawns and one other piece.'),
        stage('close', 'Quick quiz', 1, 'Coach asks how a piece moves; children show it on the board.')],
      materials: ['chess boards', 'pieces'], observe: ['rule knowledge', 'focus', 'patience'] }),
    template({ id: 'ch-checkmate-basics', title: 'Checkmate basics', objective: 'Recognise check and checkmate in simple positions.', ageBands: A, equipment: BOARD,
      stages: [stage('warmup', 'Check or not', 1, 'Coach shows positions; children say check or not check.'),
        stage('main', 'Ways out of check', 3, 'Practise moving away, blocking and capturing to escape check.'),
        stage('explore', 'Find the mate', 2, 'Solve simple one-move checkmate puzzles.'),
        stage('close', 'Share a finding', 1, 'Children show one puzzle they solved and why it worked.')],
      materials: ['chess boards', 'puzzle cards'], observe: ['calculation', 'pattern spotting', 'explaining reasons'] }),
    template({ id: 'ch-opening-ideas', title: 'Good starting ideas', objective: 'Use simple starting ideas: control the centre, bring out pieces, keep the king safe.', ageBands: A, equipment: BOARD,
      stages: [stage('warmup', 'Centre squares', 1, 'Children find and touch the four centre squares.'),
        stage('main', 'Three starting ideas', 3, 'Coach shows the three ideas on the demo board.', 'Children play the first few moves following the ideas.'),
        stage('explore', 'Practice starts', 2, 'Play the first ten moves of a game in pairs, then stop and check the ideas.'),
        stage('close', 'What worked', 1, 'Each pair shares one idea they used.')],
      materials: ['chess boards', 'demo board'], observe: ['planning', 'rule knowledge', 'focus'] }),
    template({ id: 'ch-endgame-basics', title: 'Simple endings', objective: 'Practise simple endings with few pieces left on the board.', ageBands: ['9-12', '13+'], levels: ['beginner', 'intermediate'], equipment: BOARD,
      stages: [stage('warmup', 'Count the pieces', 1, 'Children count pieces in a position and say which side has more.'),
        stage('main', 'King and queen ending', 3, 'Coach shows how the king and queen work together to trap the other king.'),
        stage('explore', 'Try it in pairs', 2, 'One child plays the two pieces, the partner plays the lone king; then switch.'),
        stage('close', 'Tips round', 1, 'Each child shares one tip from the ending.')],
      materials: ['chess boards', 'pieces'], observe: ['calculation', 'patience', 'planning'] }),
    template({ id: 'ch-play-and-review', title: 'Play and review', objective: 'Play a friendly game and look back at one key moment.', ageBands: A, equipment: BOARD,
      stages: [stage('warmup', 'Puzzle of the day', 1, 'One short puzzle on the demo board to start thinking.'),
        stage('main', 'Friendly game', 3, 'Children play a practice game, writing or marking key moments.'),
        stage('explore', 'Look back', 2, 'Coach helps each pair find one moment where a different move was possible.'),
        stage('close', 'Shake hands and share', 1, 'Children shake hands and share one thing they noticed.')],
      materials: ['chess boards', 'score sheets or notebooks'], observe: ['sportsmanship', 'planning', 'focus'] }),
  ],
  activities: [
    activity('ch-a-best-move', 'Find the best move', 10, 'Compare options before choosing a move.', ['Set up a position on the demo board.'], ['Children list two or three possible moves.', 'Together, check what each move allows, then choose one and explain why.'], 'Offer two moves to choose from.', 'Ask what the other side would reply to each move.', A, BOARD),
    activity('ch-a-loose-pieces', 'Loose piece hunt', 5, 'Notice pieces that have no guard.', ['Set up a busy position.'], ['Children find every piece that is not protected.'], 'Coach points to the area to look in.', 'Find loose pieces for both sides.', A, BOARD),
    activity('ch-a-knight-tour', 'Knight hop', 10, 'Move the knight with confidence.', ['Place a few coins or counters on the board. The coach counts them back in.'], ['Children hop a knight to collect each counter in as few moves as they can.'], 'Use only two counters.', 'Collect them without landing on a marked square.', [...YOUNG, '9-12'], ['chess board and pieces', 'counters']),
    activity('ch-a-pawn-race', 'Pawn race', 10, 'Learn pawn moves and simple planning.', ['Only pawns on the board.'], ['Each side tries to get one pawn to the far side first.'], 'Use four pawns each.', 'Add a king for each side.', [...YOUNG, '9-12'], BOARD),
    activity('ch-a-check-spot', 'Check or not', 5, 'Recognise check quickly.', ['Prepare position cards.'], ['Coach shows a card; children say check or not check and point to the attacking piece.'], 'Use positions with only three pieces.', 'Children also say how to get out of check.', A, ['position cards']),
    activity('ch-a-mate-in-one', 'Mate in one', 10, 'Find a checkmate in one move.', ['Prepare simple puzzle cards.'], ['Children set up a puzzle and look for the move that ends the game.'], 'Coach names the piece to move.', 'Solve without moving the pieces, only by looking.', A, ['chess board and pieces', 'puzzle cards']),
    activity('ch-a-fork-finder', 'Fork finder', 10, 'Spot a move that attacks two pieces at once.', ['Set up fork puzzles.'], ['Children find the move that attacks two pieces at the same time.'], 'Use only knight forks.', 'Find a fork for any piece.', A, ['chess board and pieces', 'puzzle cards']),
    activity('ch-a-guess-move', 'Guess the next move', 10, 'Think about the other player\'s plan.', ['Coach plays out a short practice game on the demo board.'], ['Pause the game; children guess the next move and say why.'], 'Give three choices.', 'Guess the next two moves.', A, ['demo board']),
    activity('ch-a-capture-game', 'Capture game', 10, 'Practise captures and trades.', ['A few pieces each, no kings.'], ['Players take turns; whoever captures all the other pieces first finishes the game.'], 'Use only rooks and pawns.', 'Count piece values before each trade.', [...YOUNG, '9-12'], BOARD),
    activity('ch-a-blindfold-square', 'Name the square', 5, 'Learn board coordinates.', ['A board with letters and numbers on the edges.'], ['Coach names a square; children touch it on the board.'], 'Use only the bottom two rows.', 'Children name a square the coach points to.', A, BOARD),
    activity('ch-a-king-safety', 'Keep the king safe', 10, 'Notice danger around the king.', ['Set up positions with an open king.'], ['Children find one move that makes the king safer.'], 'Coach shows where the danger comes from.', 'Find two different safety moves and compare them.', A, BOARD),
    activity('ch-a-story-board', 'Piece stories', 5, 'Remember how pieces move through a short story.', ['Pieces laid out on the table.'], ['Coach tells a short story for each piece (the bishop slides on its own colour); children act the move out.'], 'One piece per class.', 'Children invent the story for a piece.', YOUNG, BOARD),
  ],
  roadmaps: [
    { id: 'ch-month-1', title: 'Thinking ahead', ageBands: A, weeks: [
      { theme: 'Pieces and safe moves', templateIds: ['ch-pieces-moves', 'ch-checkmate-basics'] },
      { theme: 'Good starting ideas', templateIds: ['ch-opening-ideas', 'ch-play-and-review'] },
      { theme: 'Tactical patterns', templateIds: ['ch-tactical-patterns', 'ch-checkmate-basics'] },
      { theme: 'Simple endings and review', templateIds: ['ch-endgame-basics', 'ch-play-and-review'] }] },
  ],
  observationDimensions: ['focus', 'pattern spotting', 'planning', 'calculation', 'patience', 'sportsmanship'],
  faqDefaults: { learn: 'How the pieces move, simple patterns, planning a few moves ahead and playing fairly, at each child\'s own pace.', bring: 'A notebook and pencil; boards and pieces are provided in class.' },
  opportunities: {
    weekend: ['Puzzle-solving workshop', 'Parent-child chess afternoon'], oneToOne: 'Individual game review session',
    short: ['Two-week holiday chess camp', 'Four-week tactics programme'],
    seasonal: [{ months: [4, 5], idea: 'Summer chess camp' }, { months: [12, 1], idea: 'Winter holiday puzzle club' }],
    advanced: 'Intermediate tactics and endings programme', onlineAllowed: true, complementary: ['Maths puzzles', 'Storytelling and reasoning'],
  },
  welcomeKit: { bring: ['Notebook', 'Pencil', 'Water bottle'], howClassesRun: 'Every class starts with a short puzzle, teaches one idea on the demo board, lets children practise in pairs and ends with sharing.' },
  review: { reviewer: 'AI-drafted; pending subject-expert review', date: '2026-12-14', safetyChecked: true },
};
