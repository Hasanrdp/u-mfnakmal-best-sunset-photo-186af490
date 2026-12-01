# Golden Terraces — Best Sunset Photo

[![Best Sunset Photo](https://make.fun/badge/u-mfnakmal-best-sunset-photo-186af490.svg)](https://make.fun/bounty/u-mfnakmal-best-sunset-photo-186af490)
[![Rank](https://make.fun/badge/u-mfnakmal-best-sunset-photo-186af490/Hasanrdp/u-mfnakmal-best-sunset-photo-186af490/rank.svg)](https://make.fun/bounty/u-mfnakmal-best-sunset-photo-186af490/leaderboard)
[![Reward](https://make.fun/badge/u-mfnakmal-best-sunset-photo-186af490/Hasanrdp/u-mfnakmal-best-sunset-photo-186af490/reward.svg)](https://make.fun/bounty/u-mfnakmal-best-sunset-photo-186af490)

One AI-generated sunset photograph: the sun low over flooded rice
terraces, its light spilling across the water in a bright path, and a
lone farmer in silhouette on a terrace ridge, planting pole in hand,
with three birds crossing the evening sky.

## The picture

- **Subject:** a true sunset — the sun sits at the horizon and colours
  the whole sky, from dusky violet overhead through rose and ember
  orange to gold at the horizon.
- **Composition:** layered flooded terraces lead the eye down to the
  sun's glitter path on the water; the farmer gives the frame a human
  focal point and a sense of scale and depth.
- **Light and colour:** warm low light that stays believable — the sky
  near the sun glows without blowing out, and the water mirrors the
  sky darker, as real floodwater does at dusk.
- **Finish:** crisp terrace edges, a soft-edged sun disc, and a gentle
  vignette; nothing smeared or broken.
- **Originality:** not a postcard beach sunset — a working landscape,
  a farmer at work in the last light.

## How it works

`main.ts` paints the picture procedurally and deterministically — no
network, no downloaded assets, no randomness at run time:

- The sky is a smooth gradient through six colour stops, with a
  glowing sun disc, a wide warm halo, and soft horizontal cloud
  patches lit by the low sun.
- Six flooded terrace bands reflect the sky, darkened and rippled,
  with a sun-glitter path shimmering down the water under the sun.
- The farmer is drawn as a silhouette — conical hat, head, torso,
  legs, arm and planting pole — with a faded, wavy reflection in the
  water below the ridge.
- A low-frequency value-noise field textures the clouds and water;
  a periodic Bayer dither and a gentle vignette finish the frame.

Every pixel is a pure function of a fixed seed, so two runs produce
byte-identical output. The image is encoded as PNG with Node's
built-in zlib (filter "Up" rows, level 9).

## Run it

```sh
node main.ts
# writes /output/entry.png (1024 x 1024, under 1 MiB)
```

`OUTPUT_DIR` may be set to choose another output directory.
