/**
 * The script. Ten chapters, the prologue and the endings.
 *
 * Wren Calloway used to testify in court about what recordings proved. Then a
 * tape Wren had certified put a man away for a fire he did not set. Now Wren
 * hunts at night in a heron mask, and the papers call the hunter the Predator.
 */

export type Speaker =
  'narrator' | 'wren' | 'odile' | 'teague' | 'pell' | 'krail' | 'encore' | 'conductor';

export const CAST: Record<Speaker, string> = {
  narrator: '',
  wren: 'The Predator',
  odile: 'Odile Marsh',
  teague: 'Inspector Teague',
  pell: 'Ida Pell',
  krail: 'Warden Krail',
  encore: 'Mister Encore',
  conductor: 'The Conductor',
};

export interface Line {
  who: Speaker;
  text: string;
}

export interface Evidence {
  title: string;
  text: string;
}

export interface Chapter {
  id: string;
  name: string;
  place: string;
  /** Position on the city map, percent. */
  map: [number, number];
  intro: Line[];
  briefing: string;
  objective: string;
  /** What is new here: [action, keyboard, touch]. */
  learn: Array<[string, string, string]>;
  evidence: [Evidence, Evidence, Evidence];
  outro: Line[];
}

const n = (text: string): Line => ({ who: 'narrator', text });
const w = (text: string): Line => ({ who: 'wren', text });
const o = (text: string): Line => ({ who: 'odile', text });
const t = (text: string): Line => ({ who: 'teague', text });

export const PROLOGUE: Line[] = [
  n('Graven. Eleven bridges, nine districts, and rain that has not let up since October.'),
  n(
    'Twelve years ago the Halloran Street mill burned with nineteen people inside. One of them was Tomas Calloway.',
  ),
  n(
    'His sibling Wren was a forensic audio analyst for the city. Wren certified the tape that convicted Joss Pell of setting the fire.',
  ),
  n('Pell died in Coldwater Prison, still saying the voice on the tape was not his.'),
  n(
    'Wren stopped testifying. Wren started listening. And whatever has been hunting the city’s liars after dark, the papers have given it a name.',
  ),
];

export const CHAPTERS: Chapter[] = [
  {
    id: 'ch01',
    name: 'The Signal',
    place: 'Radio Hill',
    map: [22, 24],
    intro: [
      o(
        'Are you on the roof? Good. Station Nine went dark in 1961. Forty minutes ago it started transmitting.',
      ),
      w('Transmitting what?'),
      o('Listen for yourself. I would rather not be the one to say it.'),
      n(
        'Under the static: a loom running. A door that will not open. Nineteen people, forty seconds, and a fire.',
      ),
      w('That is Halloran Street. Nobody recorded Halloran Street.'),
      o('Somebody did.'),
    ],
    briefing:
      'A dead station is broadcasting the last forty seconds of the Halloran Street fire. No such recording has ever existed. Cross the roofs to Station Nine and find out who is sending it.',
    objective: 'Reach the Station Nine transmitter',
    learn: [
      ['Lunge', 'Shift', 'Lunge'],
      ['Quill', 'J or F', 'Quill'],
      ['Grapple or use', 'E', 'Use'],
      ['Echo sense', 'Q', 'Sense'],
    ],
    evidence: [
      {
        title: 'A fresh cable',
        text: 'New copper, spliced into sixty-year-old line. Cut this week, and by someone careful.',
      },
      {
        title: 'Brass pebble',
        text: 'A listening device the size of a thumbnail, mortared into the chimney. It has been there for years.',
      },
      {
        title: 'Engineer’s hum',
        text: 'Whoever set the transmitter hummed while they worked. The echo is too worn to place.',
      },
    ],
    outro: [
      w(
        'The carrier wave has a second message folded under it. An address. Fourteen Tanner’s Row.',
      ),
      o('That is where the Pell girl lives. Joss Pell’s daughter.'),
      w('Then somebody wants me at her door.'),
      o('Or wants you to get there too late.'),
    ],
  },
  {
    id: 'ch02',
    name: 'Tanner’s Row',
    place: 'The Old Leather Quarter',
    map: [40, 40],
    intro: [
      t(
        'You are late. She has been gone since nine. Door bolted from the inside, window painted shut, nobody in the room.',
      ),
      w('Inspector. You could have locked me out of this one.'),
      t(
        'My sergeant wants to write “ran away” and go home. I would like somebody to look at it who can actually hear.',
      ),
      w('A room remembers what was said in it. Give me ten minutes.'),
      t('You have until the men outside get bored. They are not mine.'),
    ],
    briefing:
      'Ida Pell has vanished from a locked room. Sweep the Row for three echoes, then work out how she left. The door at the end of the lane will not open for half a story.',
    objective: 'Find three echoes and solve the locked room',
    learn: [['Echo ledges hold your weight only while echo sense is on', 'Q', 'Sense']],
    evidence: [
      {
        title: 'On the roof',
        text: 'A woman’s breath, and two sets of boots. She was on her feet. Nobody was carrying her.',
      },
      {
        title: 'Inside the room',
        text: 'The bolt slides home, and then a voice says goodnight. It is Ida’s voice. It has no room around it at all.',
      },
      {
        title: 'Fire escape',
        text: 'A spool, still turning. Someone played a recording of Ida into her own empty room.',
      },
    ],
    outro: [
      w(
        'She was already gone when the neighbours heard her say goodnight. They heard a recording.',
      ),
      t('Recordings do not slide bolts.'),
      w(
        'A magnet does. The voice was there so that you would have a time of death, Inspector, once they gave you a body.',
      ),
      t('They? Who is they?'),
      w('There is tar and salt on the spool. I am going to go and ask at the docks.'),
    ],
  },
  {
    id: 'ch03',
    name: 'The Salt Docks',
    place: 'Graven Harbour',
    map: [79, 63],
    intro: [
      o(
        'Pier Six. The manifest says table salt. It takes four armed men and three searchlights to guard table salt, apparently.',
      ),
      w('They will be listening as well as looking.'),
      o(
        'Then do not give them anything. Stay out of the lamps. If you must be seen, be seen once.',
      ),
    ],
    briefing:
      'Tonight’s cargo is guarded far too well. Cross Pier Six without being seen: light fills the exposure meter, deep shade empties it. A quill will put out any lamp in reach.',
    objective: 'Cross Pier Six unseen and open the cargo',
    learn: [
      ['Stand in shade to hide from lamps and lanterns', 'Move', 'Move'],
      ['Put out a lamp', 'J or F', 'Quill'],
    ],
    evidence: [
      {
        title: 'Crate of pebbles',
        text: 'Hundreds of brass listeners in sawdust, stamped with a tuning fork. Enough for every lamp post in the city.',
      },
      {
        title: 'Night foreman',
        text: '“The Choir pays by the street. Finish the east side and we never have to guess what anyone said again.”',
      },
      {
        title: 'Ida’s voice, live',
        text: '“I never signed anything for St. Orrin’s.” She was here, awake and arguing, two nights ago.',
      },
    ],
    outro: [
      w('They call themselves the Choir. They have been putting ears in the walls for years.'),
      o('Wren. How many?'),
      w('Enough that nobody in Graven has had a private conversation since the fire.'),
      o('...And the girl?'),
      w('St. Orrin’s Sanatorium. She was signed in as a patient.'),
    ],
  },
  {
    id: 'ch04',
    name: 'The Orrin Files',
    place: 'St. Orrin’s Sanatorium',
    map: [86, 20],
    intro: [
      n('St. Orrin’s closed nine years ago. The electricity bill has gone up every year since.'),
      o(
        'The records room is on the upper ward. It opens to a sound, not a key. Five tones, I think.',
      ),
      w('How do you know that?'),
      o('I worked in radio for forty years, dear. I know a tone lock when I hear one.'),
    ],
    briefing:
      'The wards are dark and the corridors are wired with cutting beams. Restore the relay, play the tone lock back to itself, and find out who else has been admitted here.',
    objective: 'Open the records room and cut the beams',
    learn: [
      ['Lunge passes through beams and rounds', 'Shift', 'Lunge'],
      ['Echo sense lights the dark', 'Q', 'Sense'],
    ],
    evidence: [
      {
        title: 'Admission list',
        text: 'Forty-one patients. All of them witnesses. All of them had told a court something inconvenient.',
      },
      {
        title: 'Rehearsal',
        text: 'A frightened man repeats one sentence eighty times until it sounds calm. They keep only the last take.',
      },
      {
        title: 'File 19-H',
        text: 'Halloran Street. “Pell, J. Composite voice, eleven sources. Certified authentic by W. Calloway.”',
      },
    ],
    outro: [
      {
        who: 'pell',
        text: 'You are the one who certified it. You sat in that chair and said it was him.',
      },
      w('Yes.'),
      {
        who: 'pell',
        text: 'He forgave you, you know. He said you sounded as though you believed it. I have not decided yet.',
      },
      w('You do not have to. Can you walk?'),
      {
        who: 'pell',
        text: 'There is a door in the cellar. The men who come at night use it. It goes down and down.',
      },
    ],
  },
  {
    id: 'ch05',
    name: 'The Undercroft',
    place: 'Beneath the City',
    map: [52, 78],
    intro: [
      o('Those are the old flood vaults. They were sealed before I was born.'),
      w(
        'They have been unsealed. There is cable down here as thick as my arm, and all of it runs one way.',
      ),
      o('Wren, the harbour gauge just jumped a foot. Somebody has opened the sluices.'),
      w('Somebody heard me come in.'),
    ],
    briefing:
      'The Choir’s cables all pass through the flood vaults, and the Choir has just opened the sluices. Follow the cable up and out. Do not stop to admire the brickwork.',
    objective: 'Climb out ahead of the flood',
    learn: [['Grapple from ring to ring; jump to let go early', 'E, then Space', 'Use, then Jump']],
    evidence: [
      {
        title: 'Junction plate',
        text: 'Every line in the city meets here and leaves by a single trunk. It climbs toward Meridian Tower.',
      },
      {
        title: 'Two voices',
        text: '“She will never agree to it.” “She already has. She built it.” Neither one says a name.',
      },
      {
        title: 'A tune in the pipe',
        text: 'The same hum as Station Nine. Closer now. You have heard it every night for six years.',
      },
    ],
    outro: [
      w('Odile. What do you hum when you work?'),
      o('What an odd question.'),
      w('The trunk line goes to the Meridian Tower.'),
      o('Then I suppose you had better go up and look. I am sorry, Wren. I truly am.'),
      n('The line clicks. For the first time in six years, there is nobody on the other end.'),
    ],
  },
  {
    id: 'ch06',
    name: 'The Meridian Secret',
    place: 'Meridian Tower',
    map: [55, 18],
    intro: [
      n('Meridian Tower. Fifty-one storeys of glass, and a floor that is missing from the lift.'),
      w('Odile? ...No. All right. On my own, then.'),
    ],
    briefing:
      'The trunk line ends at the top of the Meridian Tower. Ride the service lifts, time the beams, and find the drawing that says who designed the city’s ears.',
    objective: 'Climb the tower and identify the architect',
    learn: [['Ride lifts; combine everything you have', '', '']],
    evidence: [
      {
        title: 'Site photograph',
        text: 'Station Nine, thirty years ago. A young engineer is holding a brass pebble up to the light, and laughing.',
      },
      {
        title: 'Letter of resignation',
        text: '“I built a thing to find people under rubble. You are using it to put them there. O. Marsh.”',
      },
      {
        title: 'The second signature',
        text: 'Under hers, on the revised plans: T.C. The ink is dated four years after the Halloran Street fire.',
      },
    ],
    outro: [
      w('It was you. You designed it. And you sent the signal.'),
      o(
        'I built it for earthquakes. I left when I understood what they wanted. I ought to have said so out loud, and I was afraid.',
      ),
      o(
        'So I sent you the one recording you would never be able to ignore. I am a coward, dear, but I am a thorough one.',
      ),
      w('Who is T.C., Odile?'),
      o('...There is a man in Coldwater who can prove it. Get to him before Krail does.'),
    ],
  },
  {
    id: 'ch07',
    name: 'Coldwater',
    place: 'Coldwater Prison',
    map: [80, 88],
    intro: [
      t(
        'I cannot be here, so I am not. The east gate has a fault in ten minutes. It will last for five.',
      ),
      w('You believe me, then.'),
      t(
        'I played my own testimony back, from the Mercer trial. I never said half of it. It was my voice.',
      ),
      t(
        'Krail runs this place like a kennel. He has a hammer. I mention it because people tend to notice too late.',
      ),
    ],
    briefing:
      'The Choir’s first sound editor is serving life in Coldwater, and Warden Krail has orders to make it a short one. Fight through the cell blocks and get past the Warden.',
    objective: 'Break through the blocks and defeat Warden Krail',
    learn: [
      [
        'Krail’s armour is solid. Let him charge a wall, then strike',
        'Shift or J',
        'Lunge or Quill',
      ],
    ],
    evidence: [
      {
        title: 'Cell 9, Joss Pell',
        text: 'Scratched under the paint, and still faintly audible: “Tell her the voice had a cold. I never had a cold.”',
      },
      {
        title: 'The editor’s confession',
        text: '“The boy brought me the recordings himself. He was burned down one side. He said his name was Tomas.”',
      },
      {
        title: 'Krail’s standing order',
        text: '“No harm to the heron. The Conductor wants Calloway to hear the finale.”',
      },
    ],
    outro: [
      {
        who: 'krail',
        text: 'He said you would come. He said to let you get this far. I thought that was bad manners.',
      },
      w('Who said?'),
      { who: 'krail', text: 'You have the ears for it. Work it out.' },
      n(
        'In the infirmary, the old editor holds up a photograph. Two children on the steps of the Halloran Street mill.',
      ),
      w('He is dead. I buried him.'),
      n(
        '“You buried a box,” says the editor. “He was on the night mail to the old terminus. He still takes it.”',
      ),
    ],
  },
  {
    id: 'ch08',
    name: 'The Last Train',
    place: 'The Abandoned Line',
    map: [35, 90],
    intro: [
      o(
        'You are not speaking to me. That is fair. But I can hear your train, and there is another coming apart behind it.',
      ),
      w('They have mined the line.'),
      o('Then run toward the engine. I will call the signals for you. Please let me do that much.'),
      w('...Call them.'),
    ],
    briefing:
      'The night mail is carrying the Choir’s master reels to the old terminus, and the Choir is blowing the tunnel behind it. Run the roofs to the engine before the collapse reaches you.',
    objective: 'Outrun the collapse and reach the engine',
    learn: [['Signal gantries flash red, then come at waist height: jump', 'Space', 'Jump']],
    evidence: [
      {
        title: 'Reel 1',
        text: 'Tomas, aged nineteen: “If people heard what was really said, they would never forgive each other. I can fix that.”',
      },
      {
        title: 'Reel 7',
        text: 'Mill doors, chained. Not by Pell. “They were going to expose the pilot scheme. It was only meant to be the archive.”',
      },
      {
        title: 'Reel 12',
        text: 'Your own voice in the witness box, and behind it, in the gallery, someone humming along.',
      },
    ],
    outro: [
      w(
        'The pilot scheme was in the mill. The workers found it. He chained the doors to burn the archive and he did not check who was inside.',
      ),
      o('He was a boy. I gave him the keys. I have thought about that every day.'),
      w('He built the tape that convicted Pell. And he let me certify it.'),
      o(
        'The train is stopping, Wren. That is the Orpheum. Nobody has played the Orpheum in years.',
      ),
    ],
  },
  {
    id: 'ch09',
    name: 'The Encore',
    place: 'The Orpheum Theatre',
    map: [12, 86],
    intro: [
      {
        who: 'encore',
        text: 'Good evening, and welcome! Please take your seat. Please also take the floor, some of it is not there.',
      },
      w('Where is the Conductor?'),
      {
        who: 'encore',
        text: 'Tuning up. I am the warm-up act. I do voices, I do faces, and I have done several of your friends.',
      },
      { who: 'odile', text: 'Wren, it is me. Drop your guard and walk forward.' },
      w('Odile never says “it is me”. She says “are you on the roof”.'),
      { who: 'encore', text: 'Oh, very good. A listener! It has been years.' },
    ],
    briefing:
      'Half of the Orpheum is a recording of itself. Floors, walls and actors may not be there. Trust echo sense over your eyes, and find the one Encore who is breathing.',
    objective: 'See through the show and silence Mister Encore',
    learn: [['False walls and floors fade under echo sense', 'Q', 'Sense']],
    evidence: [
      {
        title: 'Prompt book',
        text: 'Tonight’s programme: at midnight, every bell in Graven will play a new past to anyone who can hear it.',
      },
      {
        title: 'Dressing room',
        text: 'A man practises being Joss Pell. He is excellent. He weeps afterwards, and nobody asked him to.',
      },
      {
        title: 'House seat 19-H',
        text: 'One seat is kept clean. Someone sits here on the anniversary each year and plays forty seconds of tape.',
      },
    ],
    outro: [
      {
        who: 'encore',
        text: 'I was a real actor once. He gave me an audience that could never leave. You would be surprised how quickly that spoils.',
      },
      w('Midnight. Where?'),
      {
        who: 'encore',
        text: 'Where do you hang the biggest bell in the city? Break a leg, Calloway. He would so like it to be a duet.',
      },
    ],
  },
  {
    id: 'ch10',
    name: 'Echoes of Graven',
    place: 'The Belfry',
    map: [38, 8],
    intro: [
      o('Are you on the roof?'),
      w('I am on the roof.'),
      o(
        'At midnight the Great Bell carries his edit to every pebble in the city. People will wake up remembering a kinder Graven that never happened.',
      ),
      w('And nineteen people will have died of nothing in particular.'),
      {
        who: 'conductor',
        text: 'Hello, Wren. Come up. Mind the third stair; it always did stick.',
      },
    ],
    briefing:
      'Climb the Belfry before midnight. The Conductor is shielded by three resonators: break them with quills, bring him down, and strike while he falls. Then decide what the city gets to hear.',
    objective: 'Stop the Conductor before the bell tolls',
    learn: [['Break all three resonators, then attack', 'J, then Shift', 'Quill, then Lunge']],
    evidence: [
      {
        title: 'Stairwell',
        text: 'Two children racing up these steps. The older one lets the younger one win.',
      },
      {
        title: 'The box they buried',
        text: 'Sand, and a reel. “Forgive me” is spliced from eleven different days. He could not say it in one take.',
      },
      {
        title: 'The first echo',
        text: 'Halloran Street, before the fire. Nineteen people, singing at their looms. This is what he has been trying to erase.',
      },
    ],
    outro: [],
  },
];

export const ENDING_COMMON: Line[] = [
  {
    who: 'conductor',
    text: 'I only wanted it to stop hurting. For everyone. You could have let them have that.',
  },
  w('You could have let them have the truth, and somebody to be angry at.'),
  { who: 'conductor', text: 'They will be angry at you as well.' },
  w('I know. Come down, Tomas. I am going to hold the ladder.'),
];

export const ENDING_WHOLE: Line[] = [
  n('At midnight the Great Bell rang once, and Graven heard itself.'),
  n(
    'It heard forty-one witnesses say what they had really said. It heard nineteen weavers singing. It heard Wren Calloway tell a court, in perfect good faith, a thing that was not true.',
  ),
  t(
    'There will be a hearing. Several hundred, I expect. You will be asked to testify at all of them.',
  ),
  w('Good. I would like to correct the record.'),
  { who: 'pell', text: 'I heard your part. You could have cut it. I have decided, by the way.' },
  n(
    'She did not say what she had decided. She sat down on the next step, and the two of them listened to the rain.',
  ),
  o('Are you on the roof?'),
  w('Always.'),
];

export const ENDING_WITHHELD: Line[] = [
  n('At midnight the Great Bell rang once, and Graven heard itself. Nearly all of itself.'),
  n(
    'Forty-one witnesses. Nineteen weavers, singing. And one gap, eleven seconds long, where an expert witness ought to have been.',
  ),
  t('There is a hole in the Pell file. Do you know anything about that?'),
  w('...Old tape. It happens.'),
  { who: 'pell', text: 'I know what goes in that gap. I was in the room. I was nine.' },
  n(
    'She left the door open behind her. The rain came in. Somewhere under the city a brass pebble went on listening, and remembered.',
  ),
  o('Are you on the roof?'),
  n('Nobody answered for a long time.'),
];

export function chapter(id: string): Chapter | undefined {
  return CHAPTERS.find((c) => c.id === id);
}

export function evidenceFor(levelId: string, order: number): Evidence {
  return (
    chapter(levelId)?.evidence[order] ?? {
      title: 'A stray echo',
      text: 'Someone laughing on a stairwell, years ago. It goes in the case file anyway.',
    }
  );
}
