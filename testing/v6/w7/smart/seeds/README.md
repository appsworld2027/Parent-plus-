# Fictional coaches for the checks of P296

Local services only (`testing/v6/w7/stack/up.sh`). Run from `/home/user/Parent-plus-`: `python3 testing/v6/w7/smart/seeds/seed_f.py out.json`, then the probe with `SMART_F=out.json` and `SMART_SHOTS=<folder>/`.

| Seed | Probe |
|---|---|
| `../types_seed.py` (as `SMART_TYPES`) | `types`, `steps`, `growth`, `held` |
| `seed_f` | `single` |
| `seed_g` | `course` |
| `seed_h` | `late` (`DURING=1`: while the class runs) |
| `seed_i` | `held` |
| `seed_e`, `seed_e2` | `growth`, empty places |
| `seed_k` | `ask` |
| `seed_n` | `settle` |
| `seed_w` | `away` |
| `seed_o` | `oldscreens` (`OFF_URL`: a build with V6 off) |

Traps: moving a saved plan in time needs `set session_replication_role=replica`, else the database stamps it as new. Move the whole timetable and the approval together. A class whose hour is over today shows "class done" instead of the next class. Set `jit = off` on a local PostgreSQL (QA-DEF-13621).
