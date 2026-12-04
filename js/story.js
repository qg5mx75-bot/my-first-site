// Story data: endings, decision structure (shared by the game and the flowchart).
window.STORY = (function () {
  const GUESSES = {
    rock: { label: 'The oasis beyond the great rock', short: 'the oasis beyond the great rock' },
    north: { label: 'The northern springs', short: 'the northern springs' },
    desert: { label: 'Whatever the desert shows', short: 'whatever the desert shows' }
  };

  const STANCE_LINES = {
    silent: 'You said nothing when the hand fell. The guide’s rules still live inside you, even now that he is gone.',
    voice: 'Your own shout still rings in your ears: “We will not be insulted!” You found your voice. Now you must find a way.',
    shield: 'The youth you shielded walks close beside you, one hand on his burning cheek. He has not left your side since.'
  };

  // Eight endings. "night" endings are opened by a stance line.
  const ENDINGS = {
    E1: {
      title: 'Two words', theme: 'The van: the illusion of safety · silenced communication',
      text: [
        '“Sorry, I don’t have one.” Two words, two more. That is all it takes.',
        'The guide stops as if he had seen you with a third eye. “To the van,” he says firmly.',
        'Inside the van there is shade, water and a soft seat. Through the dusty window you watch the line of gray jumpers grow small. You are safe. You are also out. The van follows the race slowly, close enough to see it, never part of it again.'
      ],
      meaning: "This ending is about how easily a system silences us. One whisper, one third eye, and you are set aside. The van gives you shade and water, yet it is also a quiet exile, a life watched through glass. Mahfouz asks you: was that safe seat worth the road you lost?",
      q: 'Is the van a punishment or a rescue? Why might Mahfouz make “safety” feel like defeat?'
    },
    E2: {
      title: 'A hand offered', theme: 'The individual vs the oppressive system',
      text: [
        'You stop, and you hold out your hand. The young man looks at you as if no one has touched him all day.',
        'The whistle screams. “To the van! Both of you!”',
        'You help him limp across the hot sand. Behind you, the line runs on and nobody looks back. Kindness was never written on the race card, and the system has no rule for it, only a punishment.'
      ],
      meaning: "You chose a person over the prize. The race had rules for speed and for silence, but no rule for mercy, so mercy was punished. You lost the race and kept your humanity. Mahfouz leaves you to decide which of the two was really being tested.",
      q: 'Was helping him a failure in the race, or a victory over it? What does the system value more than people?'
    },
    E3: {
      title: 'The will gives way', theme: 'The absurdity of the task',
      text: [
        'You fall into step with the two young men. Nobody speaks. There is nothing left to say.',
        'From the van’s window you watch the guide, tall and tireless, almost superhuman, lead the others into the dusk.',
        'You will never know where the oasis was. For a whole day you suffered for a prize you could not name. Perhaps it never mattered at all.'
      ],
      meaning: "Your will gave way, not because you were weak, but because the task never explained itself. Mahfouz shows how people can suffer a whole day for a prize that no one can name. When the reason is missing, even the strongest legs grow heavy. So ask yourself: what are we really running for?",
      q: 'Why do the participants accept so much suffering for a vague prize? Is the race “an entertaining game” or something else?'
    },
    E4: {
      title: 'Waiting to be found', theme: 'Depending on an authority that has already failed',
      night: true,
      text: [
        'You sit down where the lamp once stood. “They will come for us,” someone says. “They have to.”',
        'The hours pass. The cold arrives before anyone else does. Above you the stars stay silent and very far away.',
        'You wait, as you have waited all day, for a man with a whistle to tell you what to do.'
      ],
      meaning: "When the guide vanished, you chose to wait for him to come back. It feels like patience, but it is the same obedience in a new shape. Mahfouz warns us not to lull ourselves with a wish: the authority that left you will not return to save you. Freedom stood in front of you, and you sat down to wait.",
      q: '“Don’t lull yourself with a wish that may or may not come true!” Is waiting wise, or is it a kind of surrender?'
    },
    E5: {
      title: 'Back toward the old order', theme: 'The collapse of old structures · the failure of authority',
      night: true,
      text: [
        'You follow the van’s tracks back the way you came, toward the Club, the Board, the Supreme Committee.',
        'At first the tracks are deep and clear. Then the night wind rises and, grain by grain, the sand fills them in.',
        'Soon you are following only the memory of a road.'
      ],
      meaning: "You tried to walk back into the old world: the Club, the Board, the Committee. But the wind had other plans. In Mahfouz's desert, the past cannot be followed home; its roads are already disappearing. When an old order collapses, it does not wait for us to return.",
      q: 'Why does the wind erase the tracks? Can people return to an old order after it has abandoned them?'
    },
    E6: {
      title: 'The oasis on the card', theme: 'The journey matters more than the destination',
      night: true,
      text: [], // built from the player's guess
      meaning: "You held on to the goal printed on the card, the oasis everyone dreamed of. Yet whether you reach it matters less than you think. For Mahfouz, the meaning lives in the journey itself: the thirst, the arguments, the courage. The destination was only the reason you started walking.",
      q: 'Does the prize still matter at the end of the story? What is the real “destination” of the journey?'
    },
    E7: {
      title: 'Following the stars', theme: 'Searching for meaning in an indifferent universe · existential freedom',
      night: true,
      text: [
        'Someone points up. “Travellers have followed the stars for a thousand years.” So you walk beneath them.',
        'They are beautiful, and they do not care. They show you a direction, but not a meaning. The meaning you must make yourselves.',
        'For the first time, nobody is giving orders. Freedom, you discover, is a terrifying thing.'
      ],
      meaning: "You chose the stars: beautiful guides that never speak. No whistle, no orders, only an endless sky and your own decision. This is existential freedom. The universe can show you a direction, but never a meaning; that, you must make for yourself. It is frightening, and it is the first truly free step you have taken.",
      q: 'Is freedom empowering or terrifying for the characters? Which do you think it is for Mahfouz?'
    },
    E8: {
      title: 'An appointment with the sun', theme: 'The open ending · uncertainty',
      night: true,
      text: [
        'You climb the big hill with your group and sit close together against the cold, facing east.',
        'Below you, four other groups move off into the dark, each one sure of its way. You cannot tell where any of them will arrive.',
        '“It was as if they had an appointment with the rise of the sun.” Slowly, very slowly, the edge of the sky begins to change colour.'
      ],
      meaning: "You chose to face the dawn together. Mahfouz ends his story at the edge of sunrise, and so does yours: no one knows who survives, or where the others arrive. An open ending is both a gift and a challenge. The story stops here, but its question goes on in you: what will you do when the sun comes up?",
      q: 'Why does Mahfouz end the story before we learn whether anyone survives? How would you end it?'
    }
  };

  function oasisText(guess) {
    const g = {
      rock: 'You turn back toward the great rock, the one shaped like the Sphinx’s head. You wrote “the oasis beyond the great rock” on your card this morning. Now you will find out if you were right.',
      north: 'You wrote “the northern springs” on your card this morning. You find the brightest star in the north and walk toward it, toward a place you have only seen on old maps.',
      desert: 'This morning you wrote “whatever the desert shows”. You refused to pretend you knew. So now you simply walk, and let the desert show you.'
    }[guess || 'desert'];
    return [g, 'You do not know if the oasis exists. But every step is yours. No whistle, no rule, no prize. For the first time all day, the journey belongs to you.'];
  }

  // Decision structure (used by flowchart).
  const DECISIONS = [
    { id: 'D1', n: 1, title: 'The appointed morning', time: 'dawn', q: 'Write your guess on the card',
      opts: [{ id: 'd1a', t: 'Oasis beyond the great rock' }, { id: 'd1b', t: 'The northern springs' }, { id: 'd1c', t: 'Whatever the desert shows' }] },
    { id: 'D2', n: 2, title: 'The silence', time: 'dawn', q: '“Have you got a match?”',
      opts: [{ id: 'd2a', t: 'Say nothing' }, { id: 'd2c', t: 'Slip him your matchbox' }, { id: 'd2b', t: 'Whisper “Sorry, I don’t have one”', end: 'E1' }] },
    { id: 'D3', n: 3, title: '“Copy me!”', time: 'noon', q: 'A young man stumbles',
      opts: [{ id: 'd3a', t: 'Keep running' }, { id: 'd3c', t: 'Look back, then run on' }, { id: 'd3b', t: 'Give him your hand', end: 'E2' }] },
    { id: 'D4', n: 4, title: 'Lunch at the great rock', time: 'noon', q: 'Idealist or sadist?',
      opts: [{ id: 'd4a', t: '“Rules are rules”' }, { id: 'd4b', t: '“Power brings out the best and the worst…”' }, { id: 'd4c', t: '“My friends told me not to come”' }] },
    { id: 'D5', n: 5, title: 'The sun goes down', time: 'dusk', q: 'Two men give up',
      opts: [{ id: 'd5b', t: 'Go on for the pride of winning' }, { id: 'd5c', t: 'Go on to see how it ends' }, { id: 'd5a', t: 'Walk to the van with them', end: 'E3' }] },
    { id: 'D6', n: 6, title: 'The slap', time: 'night', q: 'The guide strikes the youth',
      opts: [{ id: 'd6a', t: 'Stay silent' }, { id: 'd6b', t: 'Shout “We will not be insulted!”' }, { id: 'd6c', t: 'Step between them' }] },
    { id: 'D7', n: 7, title: 'Five schools of thought', time: 'night', q: 'The van leaves. Join a group',
      opts: [{ id: 'd7a', t: 'Stay until rescued', end: 'E4' }, { id: 'd7b', t: 'Follow the van’s tracks', end: 'E5' },
        { id: 'd7c', t: 'Walk to the oasis on your card', end: 'E6' }, { id: 'd7d', t: 'Follow the stars', end: 'E7' },
        { id: 'd7e', t: 'Climb the hill, wait for the sun', end: 'E8' }] }
  ];

  // Breaking the guide's rules yourself, while you walk: the van ending, told three ways.
  const VAN = {
    behind: { end: 'E3', title: 'Left behind',
      text: ['Step by step the line pulled away from you, and you let it go.',
        'The whistle screamed twice. “You there! You fell behind. To the van!”',
        'From the van’s window you watch the gray jumpers shrink into the heat. For a whole day you suffered for a prize you could not name. Perhaps it never mattered at all.'],
      meaning: 'You stopped keeping pace, and the race simply left you behind. Mahfouz’s guide never waits: the system moves on, and whoever cannot follow is set aside without a second look. Was it weakness, or did some part of you refuse to run toward a prize nobody could name?' },
    ahead: { end: 'E1', title: 'Ahead of the guide',
      text: ['For a few proud steps you were ahead of everyone, even him.',
        'The whistle cut the air. “Nobody walks ahead of the guide. To the van!”',
        'Inside the van there is shade, water and a soft seat. Through the dusty window you watch the line of gray jumpers move on behind the tall man, exactly where he wants them.'],
      meaning: 'You tried to set your own pace, and the system could not allow it. In Mahfouz’s desert even running too well is a crime, because the guide must always be first. Ask yourself: was the race ever about speed, or only about obedience?' },
    away: { end: 'E1', title: 'Out of line',
      text: ['You stepped out of the line to see the desert with your own eyes.',
        'The whistle found you at once. “Back in line? Too late. To the van!”',
        'Inside the van there is shade, water and a soft seat. You are safe. You are also out. The line closes behind you as if you had never been there.'],
      meaning: 'You wandered from the path, and the system named it disobedience. Mahfouz’s race allows only one road, the guide’s. Curiosity, the wish to look around for yourself, is exactly what the rules were written to forbid.' }
  };

  return { GUESSES, STANCE_LINES, ENDINGS, DECISIONS, oasisText, VAN };
})();
