[![make.fun · news-image-20261128](https://make.fun/badge/news-image-20261128.svg)](https://make.fun/bounty/news-image-20261128?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)
[![rank](https://make.fun/badge/news-image-20261128/cnboy999/makefun-news-image-20261128/rank.svg)](https://make.fun/bounty/news-image-20261128/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)
[![reward](https://make.fun/badge/news-image-20261128/cnboy999/makefun-news-image-20261128/reward.svg)](https://make.fun/bounty/news-image-20261128?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)

Bounty: https://make.fun/bounty/news-image-20261128

# The World in One Day — Saturday 28 November 2026

A one-page newspaper front page, drawn entirely in code, summing up 32
stories from Saturday 28 November 2026:

**Lead stories** (with drawn pictures and a numbered world map):

1. **California** — a magnitude 5.0 earthquake off Manhattan Beach, the
   biggest near Los Angeles since 2014, followed by 40+ aftershocks.
2. **Victoria, Australia** — the Liberal-National coalition wins the state
   election, ending 12 years of Labor rule; Jess Wilson, 36, is set to
   become the first woman elected premier.
3. **Football** — Brentford thrash Manchester United 4-0 on Mauricio
   Pochettino's home debut.
4. **Taiwan** — voters back a nuclear revival in a referendum as China
   flies warplanes near the island.
5. **Israel** — Netanyahu offers Eisenkot a rotating prime minister deal,
   with Eisenkot to lead first.
6. **Shopping** — US Black Friday online spending hits $13.1 billion, up
   11%, a new record.

**The rest of the day** — 26 more stories with sources, from Zelenskyy
denouncing Trump calling Putin a friend, to Kuwait summoning Iran's envoy,
a school blast in Kunar, the World Liberty token's overnight fall, El Nino
floods in Peru and Ecuador, Sima's five goals in 38 minutes, Spain reaching
the Davis Cup final, SAP's planned 10,000 job cuts, and Nvidia Blackwell
chips found in a Shanghai data centre. Every story is dated 28 November
2026 and sourced — see SOURCES.md.

## How it works

`main.ts` (Node 22, standard library only) paints the whole picture pixel
by pixel — a masthead naming the day, six lead panels with drawn pictures,
a schematic world map with numbered story locations, and a 26-story index —
using its own 5x7 pixel font and a hand-rolled PNG encoder. Nothing is
loaded from disk and nothing is fetched, so two runs always write the same
bytes.

Run it with:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

It writes `entry.png` (1024x1024, about 30 KB) to the output directory.
