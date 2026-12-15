# jsonflat-csv

[![make.fun · u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/Pras454/jsonflat-csv/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/Pras454/jsonflat-csv/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

**JSONFlat CSV** — flattens nested JSON objects into sorted dotted-column
CSV rows in pure Node, as fast as possible.

How it stays fast:

- No object graph: the rules guarantee numbers are already in
  `JSON.stringify` form and an array's text minus inter-token whitespace
  is its `JSON.stringify` text, so one raw-text scan slices those cells
  straight out of the input.
- Only strings containing escapes pay for decoding; plain strings slice.
- Dotted column names are interned in a null-prototype dictionary
  (`__proto__` and `constructor` are safe keys), rows are stored as flat
  `[columnIndex, cell]` pairs, and one default sort orders the header.

Reads the single file in `/input`, writes the CSV table (LF line ends,
quotes only where needed) to `/output`.

MIT licensed.
