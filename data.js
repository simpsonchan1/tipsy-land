/* ============================================================
   Tipsy Land — Game Data, Boards, Tokens & Card Decks
   Inspired by the PsyCat Games Tipsy Land Board Game guide.
   ============================================================ */

const TIPSY_DATA = (() => {
  // 8 vibrant party tokens with crisp inline SVG graphics
  const TOKENS = [
    {
      id: 'martini',
      name: 'Martini',
      color: '#ff4d94',
      bg: '#4b1130',
      svg: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 7h20L16 18 6 7Z" fill="#ff7db5" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M16 18v8M11 26h10" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="19" cy="11" r="2.3" fill="#ffe066"/><path d="M22 6l-5 8" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/></svg>`
    },
    {
      id: 'beer',
      name: 'Cold Brew',
      color: '#ffb703',
      bg: '#4a3104',
      svg: `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="7" y="10" width="14" height="16" rx="2.5" fill="#ffb703" stroke="#fff" stroke-width="2"/><path d="M21 13h3a2.5 2.5 0 0 1 2.5 2.5v4A2.5 2.5 0 0 1 24 22h-3" fill="none" stroke="#fff" stroke-width="2.2"/><path d="M7.5 11.5c0-2.8 2-4 4-3.2 1-2.5 4.8-2.5 5.8 0 2-.8 3.7.4 3.7 3.2" fill="#fffdf5" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/><path d="M11 15v7M15.5 15v7" stroke="#fff4d1" stroke-width="1.6" stroke-linecap="round"/></svg>`
    },
    {
      id: 'shot',
      name: 'Shot Glass',
      color: '#00e5ff',
      bg: '#083a47',
      svg: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 9h16l-2.3 16.5a2 2 0 0 1-2 1.7h-7.4a2 2 0 0 1-2-1.7L8 9Z" fill="#0d2233" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M9.6 15h12.8l-1.3 9.5a1 1 0 0 1-1 .8H11.9a1 1 0 0 1-1-.8L9.6 15Z" fill="#00e5ff"/><circle cx="14" cy="19" r="1.4" fill="#fff" opacity=".8"/><circle cx="18.5" cy="21.5" r="1.1" fill="#fff" opacity=".7"/></svg>`
    },
    {
      id: 'disco',
      name: 'Disco Ball',
      color: '#c77dff',
      bg: '#321452',
      svg: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3v4" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="18" r="10.5" fill="#9d4edd" stroke="#fff" stroke-width="2"/><ellipse cx="16" cy="18" rx="4.5" ry="10.3" fill="none" stroke="#f3d9ff" stroke-width="1.3"/><path d="M6.2 14.5h19.6M5.8 18h20.4M6.5 21.5h19" stroke="#f3d9ff" stroke-width="1.3"/><circle cx="12.5" cy="13" r="1.6" fill="#fff" opacity=".9"/></svg>`
    },
    {
      id: 'flamingo',
      name: 'Flamingo',
      color: '#ff6b6b',
      bg: '#4d1414',
      svg: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M19 9a4 4 0 0 0-7.5 1.5c0 2.5 2 4 4.5 5 2 .8 4.2 2.2 4.2 5.2A5.5 5.5 0 0 1 10 23.5" fill="none" stroke="#ff7aa2" stroke-width="4.2" stroke-linecap="round"/><circle cx="16.5" cy="8.5" r="3.8" fill="#ff7aa2" stroke="#fff" stroke-width="1.5"/><path d="M19.8 8.2l3.8 1.4-2.5 2.4-1.6-1.8" fill="#ffe066" stroke="#fff" stroke-width="1.1" stroke-linejoin="round"/><circle cx="17.2" cy="7.9" r="1" fill="#170b24"/><ellipse cx="15" cy="21" rx="6.5" ry="4.2" fill="#ff7aa2" stroke="#fff" stroke-width="1.6"/></svg>`
    },
    {
      id: 'pizza',
      name: 'Pizza',
      color: '#ff922b',
      bg: '#4d2305',
      svg: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 5L27 25c-6.5 3-15.5 3-22 0L16 5Z" fill="#ffd166" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M6.2 22.8c6 2.8 13.6 2.8 19.6 0" fill="none" stroke="#e85d04" stroke-width="4" stroke-linecap="round"/><circle cx="16" cy="14" r="2.1" fill="#e63946"/><circle cx="13" cy="19.5" r="2" fill="#e63946"/><circle cx="19.3" cy="19" r="1.9" fill="#e63946"/></svg>`
    },
    {
      id: 'crown',
      name: 'Crown',
      color: '#ffe066',
      bg: '#493905',
      svg: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 23L7.5 10l6 5.5L16 8l2.5 7.5 6-5.5L27 23H5Z" fill="#ffe066" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><rect x="5" y="23" width="22" height="3.5" rx="1.5" fill="#f59f00" stroke="#fff" stroke-width="1.5"/><circle cx="16" cy="19" r="1.7" fill="#ff4d94"/><circle cx="10.5" cy="19.5" r="1.3" fill="#00e5ff"/><circle cx="21.5" cy="19.5" r="1.3" fill="#72efdd"/></svg>`
    },
    {
      id: 'bolt',
      name: 'Party Bolt',
      color: '#4dffb5',
      bg: '#08402a',
      svg: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M18.5 4L8 18h7l-1.5 10L24 14h-7l1.5-10Z" fill="#4dffb5" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>`
    }
  ];

  // Space category definitions
  const SPACE_TYPES = {
    start: {
      label: 'Start',
      badge: 'GO',
      color: '#4dffb5',
      accent: '#063d28',
      icon: '🏁'
    },
    drink: {
      label: 'Drink',
      badge: 'SIP',
      color: '#ff922b',
      accent: '#4a2304',
      icon: '🍹'
    },
    social: {
      label: 'Social',
      badge: 'ALL',
      color: '#ffb703',
      accent: '#4d3200',
      icon: '🥂'
    },
    truth: {
      label: 'Truth',
      badge: 'TRUTH',
      color: '#38bdf8',
      accent: '#083354',
      icon: '💬'
    },
    dare: {
      label: 'Dare',
      badge: 'DARE',
      color: '#ff4d94',
      accent: '#4d0d29',
      icon: '🔥'
    },
    never: {
      label: 'Never',
      badge: 'NHIE',
      color: '#b17aff',
      accent: '#2c1152',
      icon: '🙈'
    },
    spotlight: {
      label: 'Call Out',
      badge: 'VOTE',
      color: '#ff6b6b',
      accent: '#4d1414',
      icon: '👉'
    },
    minigame: {
      label: 'Mini-Game',
      badge: 'GAME',
      color: '#00e5ff',
      accent: '#063b47',
      icon: '🎮'
    },
    team: {
      label: 'Team Dare',
      badge: 'TEAM',
      color: '#f472b6',
      accent: '#4a1233',
      icon: '🤝'
    },
    wild: {
      label: 'Wild Rule',
      badge: 'WILD',
      color: '#a3e635',
      accent: '#2a4204',
      icon: '⚡'
    },
    boost: {
      label: 'Shortcut',
      badge: '+2/+3',
      color: '#2dd4bf',
      accent: '#063d37',
      icon: '🚀'
    },
    back: {
      label: 'Stumble',
      badge: '-2/-3',
      color: '#fb7185',
      accent: '#4d101c',
      icon: '↩️'
    },
    finish: {
      label: 'Finish',
      badge: 'WIN',
      color: '#ffe066',
      accent: '#543f00',
      icon: '👑'
    }
  };

  // Classic 40-space winding path
  const CLASSIC_BOARD = [
    { type: 'start', title: 'Start', short: 'Cheers!' },
    { type: 'drink', title: 'Take 1 Sip', short: 'Take 1', sips: 1, action: 'self', text: 'Warm-up round! Take 1 sip to kick off the night.' },
    { type: 'truth', title: 'Truth', short: 'Truth' },
    { type: 'spotlight', title: 'Call Out', short: 'Vote' },
    { type: 'never', title: 'Never Have I', short: 'NHIE' },
    { type: 'boost', title: 'VIP Lane', short: 'Move +2', delta: 2, text: 'You skipped the bouncer! Strut forward 2 spaces.' },
    { type: 'dare', title: 'Dare', short: 'Dare' },
    { type: 'social', title: 'Cheers!', short: 'All Sip', sips: 1, action: 'all', text: 'Make a dramatic toast about something completely meaningless. Everybody takes 1 sip!' },
    { type: 'minigame', title: 'Mini-Game', short: 'Duel' },
    { type: 'drink', title: 'Give 2 Sips', short: 'Give 2', sips: 2, action: 'give', text: 'Point like a game-show host and hand out 2 sips however you want.' },
    { type: 'truth', title: 'Truth', short: 'Truth' },
    { type: 'wild', title: 'Wild Rule', short: 'Rule!' },
    { type: 'back', title: 'Lost Keys', short: 'Back 2', delta: -2, text: 'Oops, left your jacket at the bar! Stumble back 2 spaces.' },
    { type: 'dare', title: 'Dare', short: 'Dare' },
    { type: 'team', title: 'Team Dare', short: 'Team' },
    { type: 'never', title: 'Never Have I', short: 'NHIE' },
    { type: 'drink', title: 'Take 2 Sips', short: 'Take 2', sips: 2, action: 'self', text: 'Hydration check! Take 2 sips right now.' },
    { type: 'minigame', title: 'Mini-Game', short: 'Duel' },
    { type: 'spotlight', title: 'Call Out', short: 'Vote' },
    { type: 'boost', title: 'DJ Shoutout', short: 'Move +3', delta: 3, text: 'Your song just came on! Dance forward 3 spaces.' },
    { type: 'social', title: 'Left & Right', short: 'Neighbors', sips: 1, action: 'neighbors', text: 'Both players sitting next to you (before and after you in turn order) take 1 sip!' },
    { type: 'truth', title: 'Truth', short: 'Truth' },
    { type: 'dare', title: 'Dare', short: 'Dare' },
    { type: 'drink', title: 'Give 3 Sips', short: 'Give 3', sips: 3, action: 'give', text: 'Big tipper energy! Assign 3 sips across the table.' },
    { type: 'wild', title: 'Wild Rule', short: 'Rule!' },
    { type: 'never', title: 'Never Have I', short: 'NHIE' },
    { type: 'back', title: 'Spilled Drink', short: 'Back 3', delta: -3, text: 'Party foul! Slide back 3 spaces (careful, the floor is slippery).' },
    { type: 'minigame', title: 'Mini-Game', short: 'Duel' },
    { type: 'team', title: 'Team Dare', short: 'Team' },
    { type: 'truth', title: 'Truth', short: 'Truth' },
    { type: 'social', title: 'Waterfall!', short: 'All +2', sips: 2, action: 'all', text: 'Mini waterfall! Count 3-2-1 and everyone takes 2 sips together.' },
    { type: 'spotlight', title: 'Call Out', short: 'Vote' },
    { type: 'boost', title: 'Free Round', short: 'Move +2', delta: 2, text: 'Good karma! Breeze forward 2 spaces.' },
    { type: 'dare', title: 'Dare', short: 'Dare' },
    { type: 'drink', title: 'Take 3 Sips', short: 'Take 3', sips: 3, action: 'self', text: 'The finish line is getting close—pay the toll of 3 sips!' },
    { type: 'wild', title: 'Wild Rule', short: 'Rule!' },
    { type: 'minigame', title: 'Mini-Game', short: 'Duel' },
    { type: 'back', title: 'Plot Twist', short: 'Back 2', delta: -2, text: 'Wait, did you just forget the exit? Turn back 2 spaces!' },
    { type: 'dare', title: 'Final Dare', short: 'Dare!' },
    { type: 'finish', title: 'Tipsy Crown', short: 'Finish!' }
  ];

  // Express 28-space board (great for Speed Run Edition!)
  const EXPRESS_BOARD = [
    { type: 'start', title: 'Start', short: 'Cheers!' },
    { type: 'drink', title: 'Take 1 Sip', short: 'Take 1', sips: 1, action: 'self', text: 'Fast start! Take 1 sip.' },
    { type: 'truth', title: 'Truth', short: 'Truth' },
    { type: 'spotlight', title: 'Call Out', short: 'Vote' },
    { type: 'boost', title: 'Fast Track', short: 'Move +2', delta: 2, text: 'Cut the queue! Zoom forward 2 spaces.' },
    { type: 'dare', title: 'Dare', short: 'Dare' },
    { type: 'social', title: 'Cheers!', short: 'All Sip', sips: 1, action: 'all', text: 'Quick toast—everybody takes 1 sip!' },
    { type: 'minigame', title: 'Mini-Game', short: 'Duel' },
    { type: 'never', title: 'Never Have I', short: 'NHIE' },
    { type: 'drink', title: 'Give 2 Sips', short: 'Give 2', sips: 2, action: 'give', text: 'Hand out 2 sips to your rivals!' },
    { type: 'wild', title: 'Wild Rule', short: 'Rule!' },
    { type: 'team', title: 'Team Dare', short: 'Team' },
    { type: 'back', title: 'Red Light', short: 'Back 2', delta: -2, text: 'Too fast! Back up 2 spaces.' },
    { type: 'truth', title: 'Truth', short: 'Truth' },
    { type: 'minigame', title: 'Mini-Game', short: 'Duel' },
    { type: 'drink', title: 'Take 2 Sips', short: 'Take 2', sips: 2, action: 'self', text: 'Pit stop! Take 2 sips.' },
    { type: 'spotlight', title: 'Call Out', short: 'Vote' },
    { type: 'boost', title: 'Turbo Sip', short: 'Move +3', delta: 3, text: 'Second wind! Leap forward 3 spaces.' },
    { type: 'dare', title: 'Dare', short: 'Dare' },
    { type: 'social', title: 'Everyone!', short: 'All +2', sips: 2, action: 'all', text: 'Halfway chaos! Everybody takes 2 sips.' },
    { type: 'never', title: 'Never Have I', short: 'NHIE' },
    { type: 'wild', title: 'Wild Rule', short: 'Rule!' },
    { type: 'minigame', title: 'Mini-Game', short: 'Duel' },
    { type: 'back', title: 'Slip Back', short: 'Back 2', delta: -2, text: 'Ooh, tripped on confetti! Back 2 spaces.' },
    { type: 'team', title: 'Team Dare', short: 'Team' },
    { type: 'drink', title: 'Give 3 Sips', short: 'Give 3', sips: 3, action: 'give', text: 'Final stretch flex! Give out 3 sips.' },
    { type: 'dare', title: 'Final Dare', short: 'Dare!' },
    { type: 'finish', title: 'Tipsy Crown', short: 'Finish!' }
  ];

  // Rich prompt decks tagged by level: 'chill' | 'classic' | 'wild'
  const DECKS = {
    truth: [
      { level: 'chill', text: 'What is the most embarrassing song you genuinely sing in the shower?' },
      { level: 'chill', text: 'What is the weirdest food combination you secretly love?' },
      { level: 'chill', text: 'Show the group the last photo in your camera roll (no skipping!).' },
      { level: 'chill', text: 'What is the pettiest reason you ever stopped replying to someone?' },
      { level: 'chill', text: 'What fictional character did you have a huge crush on growing up?' },
      { level: 'chill', text: 'What is the most useless talent you are weirdly proud of?' },
      { level: 'chill', text: 'Have you ever pretended to understand a movie or book just to look smart? Which one?' },
      { level: 'classic', text: 'Who in this room would survive the longest in a zombie apocalypse—and who dies first?' },
      { level: 'classic', text: 'What is the worst lie you have ever told to get out of plans?' },
      { level: 'classic', text: 'Read the last text message you sent out loud with dramatic movie-trailer energy.' },
      { level: 'classic', text: 'What is the most impulsive purchase you made after midnight?' },
      { level: 'classic', text: 'Have you ever snooped through someone else’s phone or social media archive? Confess!' },
      { level: 'classic', text: 'What is the most awkward date moment you have ever experienced?' },
      { level: 'classic', text: 'If you had to swap lives with one person in this room for a week, who would it be and why?' },
      { level: 'classic', text: 'What is a secret talent or habit nobody here knows about you?' },
      { level: 'classic', text: 'Who in this room has the worst texting habits? Explain your case.' },
      { level: 'wild', text: 'What is the wildest thing you have done on a night out that you still barely remember?' },
      { level: 'wild', text: 'Have you ever ghosted someone and then awkwardly bumped into them in real life?' },
      { level: 'wild', text: 'Reveal the most unhinged note currently sitting in your Notes app.' },
      { level: 'wild', text: 'What is a red flag you ignored for way too long?' },
      { level: 'wild', text: 'If the group got to send one harmless text from your phone right now, who would you pick as the recipient?' },
      { level: 'wild', text: 'Confess one rule you broke as a teenager that your parents still don’t know about.' },
      { level: 'wild', text: 'What is the boldest DM or pickup line you have ever sent?' }
    ],

    dare: [
      { level: 'chill', text: 'Speak in a posh royal accent until your very next turn.' },
      { level: 'chill', text: 'Do your best 10-second impression of a celebrity chosen by the group.' },
      { level: 'chill', text: 'Let the player to your right choose your phone wallpaper for the rest of the game.' },
      { level: 'chill', text: 'Give a heartfelt 15-second Oscar acceptance speech for winning “Most Likely to Lose Their Keys.”' },
      { level: 'chill', text: 'Attempt to juggle two imaginary chainsaws while humming elevator music for 10 seconds.' },
      { level: 'chill', text: 'Balance a coaster, napkin, or empty cup on your head until your next turn.' },
      { level: 'chill', text: 'Say the alphabet backwards as far as you can in 15 seconds. Stop on a mistake = sip!' },
      { level: 'classic', text: 'Let the group look through your top 3 recently played songs and rate your taste out of 10.' },
      { level: 'classic', text: 'Do a dramatic slow-motion runway walk across the room and strike a magazine cover pose.' },
      { level: 'classic', text: 'Text “We need to talk about the ducks.” to your last non-work contact (with no context for 5 minutes).' },
      { level: 'classic', text: 'Act out the plot of your favorite movie in 20 seconds with zero words while the group guesses.' },
      { level: 'classic', text: 'Keep a completely straight face while everyone tries to make you laugh for 20 seconds.' },
      { level: 'classic', text: 'Let the player across from you send one random emoji to a friend of your choice.' },
      { level: 'classic', text: 'Sing the chorus of the last song stuck in your head like it is an emotional opera ballad.' },
      { level: 'classic', text: 'You are now the “No First Names” police until your next turn—refer to everyone as Chef, Captain, or Legend.' },
      { level: 'wild', text: 'Post a totally random one-word status like “Unbelievable.” on a group chat or story for 10 minutes.' },
      { level: 'wild', text: 'Do 10 squats while shouting a compliment to a different player on every single rep.' },
      { level: 'wild', text: 'Call a close friend and tell them you just adopted an invisible alpaca—keep them talking for 20 seconds.' },
      { level: 'wild', text: 'Read your last 3 search terms out loud without making excuses.' },
      { level: 'wild', text: 'Do your absolute worst karaoke performance of a song the group picks for 20 seconds.' },
      { level: 'wild', text: 'Swap one piece of clothing or accessory (jacket, hat, glasses, ring) with the player to your left for 3 turns.' },
      { level: 'wild', text: 'Blindfold yourself or close your eyes and guess which player is making a silly sound.' }
    ],

    never: [
      { level: 'chill', text: 'Never have I ever sung the wrong lyrics confidently in public.' },
      { level: 'chill', text: 'Never have I ever waved back at someone who was definitely waving behind me.' },
      { level: 'chill', text: 'Never have I ever pushed a door clearly marked “PULL” (or vice versa).' },
      { level: 'chill', text: 'Never have I ever stayed up past 3 AM falling down a completely bizarre internet rabbit hole.' },
      { level: 'chill', text: 'Never have I ever practiced an argument in the shower and still lost in my head.' },
      { level: 'chill', text: 'Never have I ever watched a whole season of a show in a single day.' },
      { level: 'classic', text: 'Never have I ever sent a screenshot of a conversation to the exact person in the screenshot.' },
      { level: 'classic', text: 'Never have I ever pretended to be on a phone call to avoid talking to someone.' },
      { level: 'classic', text: 'Never have I ever lied about why I was running late.' },
      { level: 'classic', text: 'Never have I ever stalked someone’s profile back more than 3 years and panicked over nearly liking a photo.' },
      { level: 'classic', text: 'Never have I ever forgotten someone’s name immediately after shaking their hand.' },
      { level: 'classic', text: 'Never have I ever eaten food that fell on the floor after silently yelling “5-second rule!”' },
      { level: 'classic', text: 'Never have I ever re-gifted a present I didn’t want.' },
      { level: 'wild', text: 'Never have I ever woken up in a place where I genuinely had to ask “Wait, where are we?”' },
      { level: 'wild', text: 'Never have I ever sent a risky late-night text and instantly turned my phone to airplane mode.' },
      { level: 'wild', text: 'Never have I ever walked out of a date early (or faked an emergency to escape).' },
      { level: 'wild', text: 'Never have I ever gotten kicked out of—or strongly warned inside—a bar or club.' },
      { level: 'wild', text: 'Never have I ever gone back to an ex even after all my friends warned me not to.' },
      { level: 'wild', text: 'Never have I ever danced on a table or bar when the music hit just right.' }
    ],

    spotlight: [
      { level: 'chill', text: 'Most likely to accidentally reply-all to the entire office.' },
      { level: 'chill', text: 'Most likely to bring snacks to an event where snacks are definitely not allowed.' },
      { level: 'chill', text: 'Most likely to spend 25 minutes picking a movie and then fall asleep 5 minutes in.' },
      { level: 'chill', text: 'Most likely to become friends with a stray dog on vacation.' },
      { level: 'chill', text: 'Most likely to forget their own birthday plan until the morning of.' },
      { level: 'classic', text: 'Most likely to get ghosted—and still send a polite follow-up meme.' },
      { level: 'classic', text: 'Most likely to start a group trip chat that turns into a 400-message debate.' },
      { level: 'classic', text: 'Most likely to text their ex at 2 AM “just checking in.”' },
      { level: 'classic', text: 'Most likely to cry during a heartfelt animated movie.' },
      { level: 'classic', text: 'Most likely to turn a “quick one drink” into a 3 AM karaoke session.' },
      { level: 'classic', text: 'Most likely to be the worst texter in the room (takes 4 business days to reply).' },
      { level: 'wild', text: 'Most likely to accidentally expose their own secret while defending themselves.' },
      { level: 'wild', text: 'Most likely to befriend the bouncer or end up behind the DJ booth.' },
      { level: 'wild', text: 'Most likely to marry someone they met in a totally ridiculous situation.' },
      { level: 'wild', text: 'Most likely to get caught talking trash about the exact person standing behind them.' },
      { level: 'wild', text: 'Most likely to propose a spontaneous flight to another country tonight.' }
    ],

    team: [
      { level: 'chill', text: 'Two-headed narrator! Together, describe your morning routine one word at a time for 15 seconds. Hesitate or laugh = both sip!' },
      { level: 'chill', text: 'Mirror dance! Stand face to face and mirror each other’s ridiculous dance moves for 15 seconds.' },
      { level: 'chill', text: 'Rhyme battle! Trade words that rhyme with “Drink” (or a word picked by the group). First to repeat loses!' },
      { level: 'classic', text: 'Compliment ping-pong! Rapid-fire compliments back and forth until someone pauses for more than 2 seconds.' },
      { level: 'classic', text: 'Mind meld! On 3, both shout a famous movie. Different answers = both take 2 sips. Match = everyone else drinks!' },
      { level: 'classic', text: 'Human statue! One teammate sculpts the other into the most dramatic heroic pose; hold it until the next turn or both sip!' },
      { level: 'wild', text: 'Bad sales pitch! Together, pitch an absurd product (like Wi-Fi-enabled socks) to the group for 20 seconds. Thumbs down = double penalty!' },
      { level: 'wild', text: 'Secret handshake! Invent a 4-move handshake right now and perform it cleanly. Group judges pass or drink!' },
      { level: 'wild', text: 'Stare-down showdown! Lock eyes without smiling or blinking. First one to crack takes 2 sips!' }
    ],

    categories: [
      'Types of cocktails or mocktails',
      'Excuses for being late',
      'Karaoke songs everyone screams',
      '90s or 2000s pop hits',
      'Late-night takeout foods',
      'Red flags on a dating profile',
      'Famous fictional villains',
      'Things you always lose',
      'Vacation destinations',
      'Brands of snacks & chips',
      'Words that rhyme with “Shot”',
      'Things in a nightclub or bar'
    ]
  };

  // Sample wild rule suggestions (players can click to autofill or type their own!)
  const WILD_SUGGESTIONS = [
    'No saying the word “drink” — sip if you slip!',
    'Everyone must drink with their non-dominant hand.',
    'Address the current leader as “Your Majesty.”',
    'Whenever someone checks their phone, they take 1 sip.',
    'Before rolling, strike a dramatic pose or roll twice back!',
    'Thumb Master: last person to copy your thumb on the table drinks!'
  ];

  // Mini-game definitions (built-in interactive widgets!)
  const MINIGAMES = [
    { id: 'rps', name: 'Rock Paper Scissors Duel', desc: 'Pick a rival and clash! Loser takes 2 sips.' },
    { id: 'highlow', name: 'Lucky Card High/Low', desc: 'Guess if the next card is higher or lower! Miss = 2 sips.' },
    { id: 'quickdraw', name: 'Lightning Tap Duel', desc: 'Wait for GREEN, then slam your button! Slowest reacts drinks.' },
    { id: 'category', name: 'Speed Category Rush', desc: 'Beat the 15-second timer naming items out loud—group calls the winner!' }
  ];

  return {
    TOKENS,
    SPACE_TYPES,
    CLASSIC_BOARD,
    EXPRESS_BOARD,
    DECKS,
    WILD_SUGGESTIONS,
    MINIGAMES
  };
})();
