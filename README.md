# SynergEX: AI Sustainability Tracker

Every prompt sent to a large language model uses real resources: electricity to run the GPUs, and water to cool the data centers they sit in. SynergEX makes that hidden cost visible. It estimates the energy and water footprint of each ChatGPT exchange as you use it, and scores how resource-efficient a given prompt is likely to be based on its length and type.
The goal is not to discourage AI use, but to build awareness, so people can make more intentional choices about when and how they prompt.

## What's in this repo
### 1. Chrome extension (SynergEX/)

A Manifest V3 extension that runs quietly on chatgpt.com and tracks your usage in the background.

* Per-prompt tracking: detects each prompt you send and the response that comes back.
* Energy and water estimates: converts each exchange into estimated kWh and mL of water.
* Daily dashboard: the popup shows today's energy, water and number of exchanges, plus the time of your last prompt.
* 14-day history: a running log of recent days so you can see trends over time.
* Private by design: all data is stored locally in your browser (chrome.storage.local). Nothing is sent anywhere, and you can wipe it with one click.

### 2. Prompt efficiency scorer (index.html + backend.py)

A web tool (also reachable from the extension's Calculate Efficiency button) that rates a prompt on a 0–100% eco-efficiency scale before you send it.

* Paste prompt, pick task type, and optionally attach a file (PDF, Word or text).
* Task types reflect how much reasoning a request demands: simple Q&A, short chat, coding/debugging, math/physics, essay/long-form writing, and deep analysis of papers or data.
* The score combines token load (70%) with reasoning complexity (30%), so a short factual question scores as highly efficient while a long analytical request on a large document scores lower.
* An optional FastAPI backend uses OpenAI's tiktoken tokenizer for exact token counts, including text extracted from uploaded files. If the backend isn't running, the page falls back to an approximate count.

## How the estimates work
- Tokens are approximated as (prompt characters + response characters) ÷ 4.
- Energy per exchange = 0.00005 kWh base + 0.0000003 kWh per token.
- Water = 0.2 L per kWh of energy, as a proxy for data-center cooling.
