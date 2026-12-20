# Split Karo

Paste a restaurant bill, tap who shared what, and everyone gets their exact share.

Most AI answers a bill question with a paragraph. Split Karo answers with the split itself: a
screen where every item carries the people who shared it, and every person's amount is already
worked out. Tap a name to take them off an item and the numbers move instantly, with no second
model call.

Built for the [Burn The Chat](https://burnthechat.com) OpenUI buildathon, Application track.

![The split screen](docs/split.png)

## Why it is not a chat wrapper

The model never writes an amount. It reads the messy bill, decides what the line items are, and
composes the screen in OpenUI Lang from a component library this app owns. The arithmetic lives in
the `Totals` component, so the screen the model drew stays correct while you tap it.

```
items = [{name: "Butter Naan", price: 180}, {name: "Tip", price: 100}]
$skip = []
i2 = ItemRow("Butter Naan", 180, @Each(people, "p", Chip(p, @Shares($skip, "Butter Naan|" + p), @Set($skip, @Toggle($skip, "Butter Naan|" + p)))))
splitCard = Card([Title("Who pays what", "md"), Totals(people, items, $skip, "Umraz")])
```

- `$skip` holds the "item|person" pairs someone was taken off.
- Each chip is wired with `@Shares` and `@Toggle`, so taps change reactive state.
- `Totals` recomputes every share from the same state, so the page can never drift from the bill.

## Run it

```bash
npm install
npx @openuidev/cli@latest generate src/lib/library.tsx --spec --out src/generated/spec.json
npm run build && npm run serve      # http://localhost:8787
```

Development with hot reload:

```bash
node server/index.mjs     # API on :8787
npx vite                  # client on :5173, proxying /api
```

### Model

Any OpenAI-compatible chat endpoint that streams works. Copy `.env.example` to `.env`:

```
MODEL_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/chat/completions
MODEL_API_KEY=your-key
MODEL_NAME=gemini-3.5-flash-lite
```

The default is a free Gemini key from [Google AI Studio](https://aistudio.google.com/apikey). The
prompt is about 9k characters, so any free tier fits. OpenUI Gateway works the same way: point
`MODEL_BASE_URL` at `https://api.thesys.dev/v1` and use your Gateway key.

## How it is put together

| Piece | What it does |
| --- | --- |
| `src/lib/library.tsx` | 14 OpenUI components (Col, Row, Card, Title, Text, Caption, Badge, Money, Stat, Divider, ItemRow, Chip, Button, Totals) plus the `@Shares` and `@Toggle` functions |
| `server/index.mjs` | Builds the system prompt from the library spec, streams the model's OpenUI Lang to the browser |
| `server/prompt.mjs` | The app's instructions: how to parse a bill, who paid, how to wire the chips |
| `src/App.tsx` | The composer and the `<Renderer>` that draws the streamed answer |

Parsing rules the prompt enforces: quantities multiply ("2 Pepsi 90" is 180), subtotal and total
lines are ignored so nothing is counted twice, tax and tip become items, and the payer is detected
from "paid by X" or "X's card".

## Licence

MIT
