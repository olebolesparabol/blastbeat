# Blastbeat

**The band is your ship, your weapons, your health bar and your soundtrack.**

A side-scrolling arcade shooter. A storm has torn a festival stage loose, and the band plays on. Other genres
are in the way. Nobody dies: whoever you hit becomes a metal fan.

## The vibe
Black metal in a black and white world. **Fire is yours, candy hurts:** red and orange belong to the band, and the
happy colours of pop and jazz are what you dodge. Gold stars belong to the reviewer, and beating him earns all five. Enemy shots are also round with a white rim, so colour is never the only sign.
Epic, fast, deadpan. Metal is the hero *and* the butt of the joke.

## How it plays
- You move and hold to play. Everyone's shots land on the beat by themselves. You never have to hit a rhythm.
- **What you see is what gets hit.** Whoever a shot hits is thrown off the stage, towards the enemies, and the storm swirls them around. Their part drops out of the song, and you have
  a few seconds to go and catch them. Is it worth it?
- The deck stops shots, so it can be used as a shield.
- The drummer never falls off. If he is hit, the last to join falls instead. If he is alone, it costs an encore.
- The score is fans. The same crowd turns up every time, but a bigger band wins more fans per person. The ones the boss calls back don't count again.
- While you shoot, the drummer plays the same beat with double pedal and double-speed snare. Blastbeats are saved for level 3.

| Member | Weapon | Job |
|---|---|---|
| Drums | A machine gun: one bullet for each kick of the double pedal | Always on |
| Bass | Grenades that go off on the beat | Groups. Joins first |
| Rhythm guitar | Chops that spread to both sides, half as often as the drums | Reaches what isn't straight ahead |
| Lead guitar | Storms of tremolo melody, and a solo that cuts through a whole line | Charges by itself. Stop playing to save it |
| Vocals | The scream | Wipes all enemy shots off the screen |
| Keyboards (bonus) | Notes that find their own target | Only joins a full band |

## The levels
Each level belongs to a family of genres, with its own place, its own song and its own jokes. There are always four kinds of
enemy: **small** ones who come in numbers, a **tank** who takes a beating, a **troublemaker** you have to hit first, and a **boss**.

| | 1. The festival | 2. The jazz club | 3. The car park |
|---|---|---|---|
| Genres | Pop and EDM | Jazz and R&B | Metalcore and nu metal |
| Small | K-pop fans: identical, in sync, shoot on the beat | Finger-snapping kittens | Mosh pit kids |
| Tank | The bass pusher: a guy behind a huge soundbox. Two bars of build-up, and then the drop | A bear with a double bass | A huge guy in even bigger trousers |
| Troublemaker | The hype man: all others dance and shoot twice as much. Hides behind the crowd | A crooner who charms a member into not playing | A clean singer who heals in the chorus |
| Boss | The DJ, who only presses Play | A very vain big band cat | The critic |
| Our song | Melodic, full of arpeggios | Heavy and swinging, all about the guitar solo | Blastbeats and atmospheric black metal |
| Chords | From Japan: Komuro, the royal road, Marunouchi | The classic 2-5-1 | |
| Status | **Built** | Not started. The jazz cats are drawn | Not started. The critic is drawn, and his fight is built |

**The takeover.** A level starts in *their* world with *their* music. With everyone who is won over, our blizzard rolls further in from the
left, and our song pushes theirs out. The boss pushes back when he arrives, and the last part has to be won from him.

**The critic** is a metal nerd with a ponytail and a goatee who only liked the demo. He reviews every level with 1 to 4 stars. Nobody gets five,
until he is the last boss. One to three stars are for the fans you win (`review` in `tuning.json`). The fourth also takes the whole band on
stage at the end, and no encores used.

The level is the song: `src/song/structure.ts`. The chords are in `src/song/chords.ts`.

## "Finished" means
1. Level 1 is published on itch.io, and played by at least two people who aren't us. **Before** level 2 is started.
2. Three levels, with the band following along from one to the next.
3. Sound that Morten approves.

Anything else goes on the list below until then.

## Later, maybe
Lift music as a fog. A cowbell.

## Where we are
| Step | Question it answers | Status |
|---|---|---|
| 1. One page | Do we agree on the idea? | Done |
| 2. Grey boxes | Is it fun? | Done, after two rounds of notes |
| 3. Level 1 | Does it have the vibe? | **Built. Morten plays and decides** |
| 4. Publish level 1 | Do others like it? | |
| 5. Levels 2 and 3 | Does it stay fun? | |
