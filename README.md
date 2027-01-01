# Boards Rapid Review — daily question cards

Each day a new board-style question is written to `posts/YYYY-MM-DD.json`, rendered to a
2-slide carousel (`-q.png` question, `-a.png` answer) and scheduled to Instagram and Facebook
through Metricool. Images are served from this repo's raw GitHub URLs, so the repo must be public.

## Render

```bash
node render.js posts/2026-12-24.json
```

## Post JSON fields

| field | required | notes |
|---|---|---|
| `date` | yes | publish date, `YYYY-MM-DD` |
| `topic` | yes | short subject tag shown on the card |
| `stem` | yes | the vignette and question |
| `choices` | yes | object, letters A–E |
| `answer` | yes | a letter in `choices` |
| `explanation` | yes | why the answer is right and the others wrong |
| `pearl` | no | one-line high-yield takeaway |
| `caption` | yes | Instagram/Facebook caption, no answer in it |
| `first_comment` | yes | reveals the answer |

The renderer refuses to write a card whose text overflows; shorten the text and rerun.

## Tip cards

A file with `"type": "tip"` renders one slide (`posts/<name>.png`) instead of a question carousel.
Fields: `type`, `date`, `topic`, `title`, `body` (array of 3–5 short paragraphs; a leading
`Label:` is highlighted), `pearl` (shown as "Exam tip"), `caption`.

## Daily file names

`D.json` (question 1), `D-b.json` (question 2), `D-tip1.json`, `D-tip2.json`.
