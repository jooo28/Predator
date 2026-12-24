/** Puzzle definitions. Rendered by PuzzleScene; pure data and rules here. */

export type Puzzle =
  | {
      kind: 'dials';
      title: string;
      brief: string;
      /** Target setting for each dial, 0..steps-1. */
      target: number[];
      start: number[];
      steps: number;
      labels: string[];
    }
  | { kind: 'tones'; title: string; brief: string; rounds: number[][] }
  | {
      kind: 'deduction';
      title: string;
      brief: string;
      questions: Array<{ ask: string; options: string[]; answer: number; wrong: string }>;
    }
  | {
      kind: 'order';
      title: string;
      brief: string;
      items: string[];
      shuffled: number[];
      wrong: string;
    }
  | {
      kind: 'choice';
      title: string;
      brief: string;
      options: Array<{ id: string; label: string; note: string }>;
    };

export const PUZZLES: Record<string, Puzzle> = {
  transmitter: {
    kind: 'dials',
    title: 'Tune the transmitter',
    brief:
      'The hidden message rides under the static. Turn the three dials until your amber wave lies exactly over the pale one.',
    target: [5, 3, 6],
    start: [2, 6, 1],
    steps: 9,
    labels: ['Pitch', 'Strength', 'Phase'],
  },
  lockedRoom: {
    kind: 'deduction',
    title: 'The locked room',
    brief: 'You have three echoes. Put them together.',
    questions: [
      {
        ask: 'The neighbours heard Ida say goodnight at nine. What did they really hear?',
        options: ['Ida, through the wall', 'A recording of Ida', 'Somebody imitating Ida'],
        answer: 1,
        wrong:
          'Her voice had no room around it. A living person, even an impressionist, always sounds like the room they stand in.',
      },
      {
        ask: 'How did Ida leave Tanner’s Row?',
        options: [
          'Carried out through the door',
          'She never lived there',
          'On her own feet, over the roof',
        ],
        answer: 2,
        wrong:
          'Think about the roof. There were two sets of boots, and a woman who was breathing hard.',
      },
      {
        ask: 'Why play her voice after she had gone?',
        options: [
          'To fix a false time for whatever came next',
          'To frighten her',
          'To cover the noise of the bolt',
        ],
        answer: 0,
        wrong:
          'The recording was not meant for Ida. It was meant for whoever would be asked about that evening later.',
      },
    ],
  },
  toneLock: {
    kind: 'tones',
    title: 'The tone lock',
    brief: 'Listen, then play it back. Each round is one tone longer.',
    rounds: [
      [0, 2, 1],
      [0, 2, 1, 3],
      [0, 2, 1, 3, 2],
    ],
  },
  architect: {
    kind: 'deduction',
    title: 'The architect’s file',
    brief: 'The vault opens to the name on the original drawings, and to the truth about it.',
    questions: [
      {
        ask: 'Who designed the listening network?',
        options: ['Warden Krail', 'Odile Marsh', 'Inspector Teague'],
        answer: 1,
        wrong:
          'Think of the hum: at Station Nine, in the flood vaults, and in your ear every night for six years.',
      },
      {
        ask: 'What was it built to do?',
        options: ['Find survivors under rubble', 'Record criminals', 'Carry the radio'],
        answer: 0,
        wrong:
          'Something that small, that sensitive, set into walls. What would a decent engineer want to hear through brick?',
      },
    ],
  },
  timeline: {
    kind: 'order',
    title: 'Splice the master reel',
    brief:
      'The reels are out of order. Put the night of the fire back the way it happened, first event at the top.',
    items: [
      'The mill workers find the pilot scheme behind the looms',
      'Tomas chains the doors to burn the archive',
      'Nineteen people die in the Halloran Street fire',
      'A false confession is cut together from eleven voices',
      'Wren certifies the tape, and Joss Pell is convicted',
    ],
    shuffled: [3, 0, 4, 2, 1],
    wrong: 'That does not play cleanly. A cause has to come before its effect.',
  },
  broadcast: {
    kind: 'choice',
    title: 'The Great Bell',
    brief:
      'The bell is yours. In one minute it will play whatever you give it to every street in Graven. Your own false testimony is on the reel with everything else.',
    options: [
      {
        id: 'whole',
        label: 'Play every echo',
        note: 'All of it, including the eleven seconds that convicted Joss Pell.',
      },
      {
        id: 'withheld',
        label: 'Play every echo but mine',
        note: 'The city gets the truth, less one expert witness.',
      },
    ],
  },
};
