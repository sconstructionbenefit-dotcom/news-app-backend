---
name: diary-to-article
description: Turn voice-transcribed diary entries (音声メモ・標準録音の文字起こし) into a researched, readable blog article and save it under articles/. Use when the user pastes dated diary/voice-memo transcripts (e.g. "■ 7月1日（水）（標準録音 2.mp3）") and asks for a記事/ブログ記事/読み応えのある文章, or says things like "日記を参照して記事を作成して", "スキル化して記事にして".
---

# Diary → Article

Converts raw, dated voice-memo transcripts into a single cohesive first-person
blog article, enriched with verified web research, and commits it to the repo.

## When to use

Trigger when the user pastes one or more `■ 月日（曜日）（録音ファイル名）` blocks
of diary/voice-memo text and asks for an article, blog post, or "記事化".
Also trigger on an explicit ask to repeat this workflow ("この作業をまたやって",
"次の日記も記事にして").

## Workflow

1. **Read all entries first.** Do not process entry-by-entry. Skim every dated
   block to find the throughlines before writing anything — a house move, a
   birth, a work transition, a recurring conflict. The article should be
   organized around 5–9 *themes*, not a diary-style day-by-day recap.

2. **Learn the established style from past articles before drafting anything.**
   `Glob` `articles/*.md`. This step is mandatory whenever prior articles
   exist — never skip straight to drafting from a blank slate.
   - Read at least the 2 most recent articles in full (read all of them if
     there are 3 or fewer). Newer articles reflect the most current style —
     if styles conflict across articles, follow the most recent one.
   - While reading, extract and note for yourself (don't show this analysis
     to the user, just apply it):
     - **Persona/voice**: any recurring nickname or self-reference the
       author uses (e.g. a blog persona name), first-person pronoun (私/
       僕/俺 etc.), and how consistently it's used.
     - **Register**: sentence-ending style (です/ます調 vs である調),
       overall formality, sentence length and rhythm, how personal/candid
       the author gets.
     - **Structure**: title phrasing pattern, whether there's an opening
       framing paragraph, `##` header style and typical count/naming
       pattern, how each section transitions into the next, how it closes
       (reflective line vs recap — match whichever the past articles
       actually do).
     - **How research is woven in**: how much space factual/researched
       context gets per topic, where in a section it's placed (upfront vs
       mid-paragraph), and the exact format of the closing references
       section (heading text, bullet vs plain links, link title style).
     - **Recurring motifs**: turns of phrase, values, or callbacks the
       author repeats across articles (e.g. a recurring theme about
       gratitude, craftsmanship, or a running metaphor) — reuse these
       naturally where the new entries genuinely support them; don't force
       a callback that doesn't fit.
   - Write the new article so that, style-wise, it reads as the same
     ongoing series as the past articles — same voice, same section
     rhythm, same references format — even though the content is new.
   - If `articles/` is empty or this is the first article, skip this step
     and write in a plain, warm first-person register without inventing a
     persona name; this first article then becomes the style baseline for
     future ones.

3. **Identify concrete, checkable claims worth researching.** Diary text is
   full of specific, verifiable details: institution/procedure names and
   deadlines (e.g. 出生届・児童手当の提出期限), named services or vendors
   (赤帽, ふるさと納税, etc.), specific monetary figures, place names, news
   events mentioned in passing (a ballgame, a TV segment), cultural/
   philosophical references (テセウスの船 etc.), or professional
   qualifications under discussion (宅建士 など). For each one, run a
   `WebSearch` to pull the real facts, current figures, and dates. Prefer
   official/primary sources (government pages, league/news sites) over blogs.
   Confirm search results against numbers already in the diary — matching
   figures (e.g. a ¥5,500 point grant matching a stated program amount)
   are strong signals you found the right source and are worth calling out.

4. **Draft the article** as a warm, first-person personal essay — not a
   listicle and not a re-narration of each entry in order. Follow the style
   learned in step 2 (or the plain baseline register if there was no prior
   article). Weave the researched facts into the prose as supporting context
   (one or two sentences each), not as bullet-point data dumps. Keep the
   author's own voice, doubts, and unresolved tensions intact (e.g.
   conflicts between family and study time) rather than resolving them
   tidily — real diaries don't wrap up neatly, and neither should the
   article.
   - Open the way past articles open (framing paragraph, title pattern,
     etc.) — or, absent precedent, with a short framing paragraph naming
     the period and the main events.
   - Use `##` section headers for each theme, roughly chronological.
   - Close the way past articles close (reflective line, callback, etc.) —
     or, absent precedent, with a short reflective ending, not a
     summary/recap.
   - End with a references section in the same format past articles use
     (default if no precedent: `**参考にした情報**` heading, bullet list of
     markdown links) listing every source actually used.
   - Length: substantial ("読み応えのある文章") — match the typical length
     of past articles, or if none exist, aim for a real blog post, not a
     summary (a month of entries typically yields ~3,000–4,500 Japanese
     characters of body text).

5. **Save the file** under `articles/` at the repo root, named
   `YYYY-MM_slug-in-romaji.md` where YYYY-MM is the month the entries cover
   and the slug is a short kebab/hyphen romanization of the main topic
   (e.g. `2026-07_ikukyu-hikkoshi-shussan.md`). Do not overwrite an existing
   article for the same month unless the user is clearly asking to revise
   that specific file — create a new dated file otherwise.

6. **Commit and push** to whatever branch is currently checked out (this
   repo's convention is author-note draft branches). Use a concise commit
   message describing the period/topic covered. Do not open a PR unless the
   user explicitly asks.

7. **Report back concisely**: the file path, a short bullet list of the
   themes/sections covered, note anything you verified via research that
   corrected or sharpened a detail from the diary (e.g. "日記の記述と実際の
   給付額が一致することを確認"), and confirm which past article(s) you
   matched the style against (or that this is the style-setting first
   article).

## Notes

- Diary text may reference sensitive personal/medical details (births,
  health). Keep the tone respectful and avoid inventing details not present
  in the source — every concrete fact in the article should trace back to
  either the diary or a cited source.
- Never invent a persona name, nickname, or biographical detail that isn't
  present in either the diary text or an existing article in `articles/`.
