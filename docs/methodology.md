# Methodology

## The problem

A booth game has to work for people standing in a queue. They should understand it instantly, finish quickly, want another go, and leave the station ready for the next person without staff stepping in. At an esports event it should also test something players actually care about.

## Approach

1. **One minute, three short rounds.** Each round tests one competitive skill: snapping to a target (Flick), raw reaction time (React) and tracking a moving target (Track). The rounds are short enough to stay intense, and the change of task keeps the minute interesting.
2. **Mouse only, no tutorial.** One click starts the game. Each round opens with a one-line card. Initials are entered with an on-screen keyboard.
3. **A score that teaches something.** The results screen doesn't just show a number. It shows hits, average and median times and accuracy for each skill, a profile name, and a tip for the weakest skill. That gives players a reason to try again and to talk about their result in the queue.
4. **Fair scoring.** Each round is worth a similar amount for a strong player. Misses and false starts cost points but never push a round below zero, so beginners don't end on a negative score.
5. **Booth reliability first.** The game logic is a pure state machine that runs on a fake clock in tests. A 1,000-session soak test plays whole games with varied scripted players. It checks that every session ends, every reset is clean, and storage stops growing once the daily cap is reached. Stuck states are covered by timeouts: the results screen and the initials screen both return to the attract screen on their own.
6. **Works offline.** The leaderboard lives in local storage and updates a second monitor instantly. The whole game is static files plus a tiny local server, so it needs no Wi-Fi.

## How it meets the category goals

| Goal | How |
| --- | --- |
| Fast and engaging, under 3 minutes | About 60 s of play, about 72 s from the first click to the score |
| Intuitive, simple controls | Mouse only, one-line round cards, on-screen initials keyboard |
| Booth-ready: clean reset, responsive under sustained use | Automatic timeouts, staff Esc reset, 1,000-session soak test, capped storage |
| A useful gamer skill | Flick, reaction and tracking drills with per-skill stats and a tip |
| Local live leaderboard without Wi-Fi | `board.html` on a second monitor, updated through BroadcastChannel, CSV export |
| Complete loop: start, play, end screen | Attract, countdown, three rounds, results (and initials), back to attract |
