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

2. **Identify concrete, checkable claims worth researching.** Diary text is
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

3. **Draft the article** as a warm, first-person personal essay — not a
   listicle and not a re-narration of each entry in order. Weave the
   researched facts into the prose as supporting context (one or two
   sentences each), not as bullet-point data dumps. Keep the author's own
   voice, doubts, and unresolved tensions intact (e.g. conflicts between
   family and study time) rather than resolving them tidily — real diaries
   don't wrap up neatly, and neither should the article.
   - Open with a short framing paragraph naming the period and the main
     events.
   - Use `##` section headers for each theme, roughly chronological.
   - Close with a short reflective ending, not a summary/recap.
   - End with a `**参考にした情報**` section listing every source actually
     used, as markdown links.
   - Length: substantial ("読み応えのある文章") — aim for a real blog post,
     not a summary. A month of entries typically yields ~3,000–4,500
     Japanese characters of body text.
   - If prior articles exist under `articles/`, skim one for established
     voice/persona (e.g. a recurring nickname the author uses for
     themselves) and stay consistent with it.

4. **Save the file** under `articles/` at the repo root, named
   `YYYY-MM_slug-in-romaji.md` where YYYY-MM is the month the entries cover
   and the slug is a short kebab/hyphen romanization of the main topic
   (e.g. `2026-07_ikukyu-hikkoshi-shussan.md`). Do not overwrite an existing
   article for the same month unless the user is clearly asking to revise
   that specific file — create a new dated file otherwise.

5. **Commit and push** to whatever branch is currently checked out (this
   repo's convention is author-note draft branches). Use a concise commit
   message describing the period/topic covered. Do not open a PR unless the
   user explicitly asks.

6. **Report back concisely**: the file path, a short bullet list of the
   themes/sections covered, and note anything you verified via research that
   corrected or sharpened a detail from the diary (e.g. "日記の記述と実際の
   給付額が一致することを確認").

## Notes

- Diary text may reference sensitive personal/medical details (births,
  health). Keep the tone respectful and avoid inventing details not present
  in the source — every concrete fact in the article should trace back to
  either the diary or a cited source.
- If entries span a period with an obvious persona/brand already established
  in this repo, keep using it; otherwise just write in first person without
  inventing a persona name.
