# tiengtrung

A small Hugo site for Vietnamese learners of Chinese, published at `https://tiengtrung.pnguyen.au/`.

The first focus is **Hán-Việt**: use Sino-Vietnamese readings as a memory aid for Chinese words. The site also has short beginner lessons.

## What's included

- **Hán-Việt word list** (`/han-viet/`): HSK 1–4 vocabulary with pinyin, Vietnamese meaning, per-character Hán-Việt reading, a per-character meaning gloss, and an example sentence.
- **Filters**: by level, topic, and view (`Gợi nhớ Hán-Việt tốt` by default, full list, or only false friends).
- **False-friend notes**: words where the Hán-Việt reading looks familiar but the meaning differs are marked `dễ nhầm` and explained.
- **Lessons** (`/bai-hoc/`): basic sentences, starter grammar, and tips for using Hán-Việt.

## Local development

This repo uses [mise](https://mise.jdx.dev/) for Hugo and [Task](https://taskfile.dev/) for commands.

```sh
# install tools
mise install

# run locally
task dev

# check word data
task check

# build
task build
```

## Word data

Word entries live in `data/words.json`. Each entry contains:

- `hanzi`, `pinyin`, `meaning_vi`, `han_viet`, `level`, `topic`
- `chars`: per-character `hanzi`, `pinyin`, `han_viet`, `gloss`
- `example`: `hanzi`, `pinyin`, `vi`
- `high_value`: whether the Hán-Việt reading is a clear mnemonic
- `false_friend`: whether the reading is easy to misread by meaning
- `note`: explanation (required for false friends)

Validate the data with:

```sh
task check
```

## Deploy

GitHub Actions (`.github/workflows/deploy.yml`) builds the site with `task build` and deploys `public/` to GitHub Pages on pushes to `main`.

To go live:

1. Set the repository Pages source to **GitHub Actions**.
2. Point DNS for `tiengtrung.pnguyen.au` to GitHub Pages.
