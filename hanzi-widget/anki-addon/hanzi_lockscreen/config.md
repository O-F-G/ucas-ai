**search**: which cards feed the widget, in normal Anki search syntax. Examples:
`deck:Chinese`, `"deck:Chinese::HSK 3"`, `tag:hsk3`, `deck:Chinese tag:radicals`.
Empty = every non-suspended note that has a Chinese field.

**include_new**: show cards you haven't studied yet (at `new_weight`).

**max_hanzi_length**: skip longer entries (sentences).

**github_token**: a GitHub token that can only create/edit gists
(github.com → Settings → Developer settings → Personal access tokens → Fine-grained →
Account permissions → Gists: Read and write). Leave `gist_id` empty and run
Tools → "Hanzi widget: sync now"; the add-on creates a secret gist and shows the URL.

**widget_url / progress_url / gist_id**: filled in automatically.

**output_dir**: optional extra folder to copy `hanzi.json` / `progress.md` into.
