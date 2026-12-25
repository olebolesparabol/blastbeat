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
| Small | K-pop fans: identical, in sync, shoot on the beat | Finger-snapping kittens with berets, in one long snake. They snap on two and four | Mosh pit kids |
| Tank | The bass pusher: a guy behind a huge soundbox. Two bars of build-up, and then the drop | A bear with a double bass. His notes bounce across the floor | A huge guy in even bigger trousers |
| Troublemaker | The hype man: all others dance and shoot twice as much. Hides behind the crowd | A crooner who blows kisses. Whoever is hit stops playing. Win him over, and everyone sobers up | A clean singer who heals in the chorus |
| Boss | The DJ, who only presses Play | Don Whiskers, big band leader and mob boss: fedora, pinstripes, and a trumpet he holds like a tommy gun. Very vain, and bald under the hat | The critic |
| Our song | Melodic, full of arpeggios | All about the guitar solo. Begins as a heavy shuffle and ends as a march in 6/8 | Blastbeats and atmospheric black metal |
| Chords | From Japan: Komuro, the royal road, Marunouchi | The classic 2-5-1, in major and in minor | |
| Status | **Built** | **Built** | Not started. The critic is drawn, and his fight is built |

**The takeover.** A level starts in *their* world with *their* music. With everyone who is won over, our blizzard rolls further in from the
left, and our song pushes theirs out. The boss pushes back when he arrives, and the last part has to be won from him.

**The critic** is a metal nerd with a ponytail and a goatee who only liked the demo. He reviews every level with 1 to 4 stars. Nobody gets five,
until he is the last boss. One to three stars are for the fans you win (`review` in `tuning.json`). The fourth also takes the whole band on
stage at the end, and no encores used.

**Level 2 has its own feel.** It is slower and it swings, so there are fewer shots, and each of them hits harder (`power` in `tuning.json`). In the
guitar solos of the song, the solo charges twice as fast. Level 1 is mostly about moving up and down. Here the bear's notes bounce, and Don
Whiskers' brass section comes from above and below, so you have to move sideways as well. When he looks in his mirror, he takes double damage.

**The song goes from swing to metal.** The riff moves from a shuffle to "duuh d d d d", the drums end in a straight "d d d tsch d d", and the
guitar thuds more and more (`heft` in `src/song/jazzSong.ts`). At the end there are strings, bells and the first tune again, slow and wide.

The level is the song: `src/levels/` and `src/song/`, one file for each level.

## "Finished" means
1. Level 1 is published on itch.io, and played by at least two people who aren't us. (This was meant to happen before level 2, but Morten chose to build that first.) **Before** level 3 is started.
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
| 3. Level 1 | Does it have the vibe? | Done. "It is fun" |
| 4. Publish level 1 | Do others like it? | |
| 5. Level 2 | Does it stay fun? | **Built. Morten plays and decides** |
| 6. Level 3 | Is the critic worth the wait? | |
