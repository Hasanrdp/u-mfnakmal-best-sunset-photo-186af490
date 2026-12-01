# Golden Terraces — Best Sunset Photo

[![make.fun](https://make.fun/badge/u-mfnakmal-best-sunset-photo-186af490.svg)](https://make.fun/bounty/u-mfnakmal-best-sunset-photo-186af490)
[![rank](https://make.fun/badge/u-mfnakmal-best-sunset-photo-186af490/Hasanrdp/u-mfnakmal-best-sunset-photo-186af490/rank.svg)](https://make.fun/bounty/u-mfnakmal-best-sunset-photo-186af490)
[![reward](https://make.fun/badge/u-mfnakmal-best-sunset-photo-186af490/Hasanrdp/u-mfnakmal-best-sunset-photo-186af490/reward.svg)](https://make.fun/bounty/u-mfnakmal-best-sunset-photo-186af490)

One AI-generated sunset photo for the [Best Sunset Photo](https://make.fun/bounty/u-mfnakmal-best-sunset-photo-186af490) bounty on make.fun.

## The picture

The sun sinks low over flooded terraced rice fields at golden hour. Every
terrace mirrors the orange and rose sky in stepped bands of light, mist
drifts through the green hills behind, and a lone farmer in a conical hat
walks a narrow path between the paddies in silhouette, small against the
glow. The sun is a large disc right at the horizon, the sky is coloured
by it, and the terraces give the frame its leading lines and depth — a
sunset with a place and a story in it, not the postcard beach everyone
has seen.

The picture is `sunset.jpg`: JPEG, 1024×1024, 247,257 bytes.

## How the entry works

`main.ts` (Node 22+) copies `sunset.jpg` byte for byte to
`/output/entry.png`. It does no network, no randomness and no drawing,
so the output is fully deterministic. Before writing it checks the
picture against a pinned SHA-256 hash and byte count, and it checks the
written file again afterwards, so a changed picture can never slip
through silently.

Run it locally with:

```sh
node main.ts
```

or, to write somewhere other than `/output` while testing:

```sh
OUTPUT_DIR=/tmp/out node main.ts
```

## Files

- `main.ts` — the entry program.
- `sunset.jpg` — the sunset picture (JPEG 1024×1024, 247,257 bytes,
  SHA-256 `90636cee3dd3f09db1f1b57b0bac4db04285a108f46dd87f461a6cd85d6b0e41`).
- `LICENSE` — MIT.
- `.makefun/owner.json` — the payout wallet that owns this entry.

## License

MIT — see `LICENSE`.
