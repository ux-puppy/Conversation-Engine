# Dialogue line format (schema v18)

Each authored line in `project.dialogueLines` is a retrieval candidate. Lines are **not** bound to player UI buttons; the planner picks a `dialogueActId`, then the engine scores lines by metadata.

## Minimal example

```json
{
  "id": "line_pasta_0",
  "text": "I once tried to burn the water while making pasta.",
  "dialogueActId": "act_joke",
  "intent": "joke",
  "topics": ["cooking", "food"],
  "tones": ["playful", "self-deprecating"],
  "emotionalContext": ["lighthearted"],
  "socialContext": ["casual"],
  "tags": ["pasta_cluster"],
  "respondsToIntent": null,
  "enabled": true,
  "sortOrder": 12
}
```

## Reply-style line

```json
{
  "id": "line_pasta_1",
  "text": "Pretty sure that's not physically possible.",
  "dialogueActId": "act_respond",
  "intent": "respond",
  "respondsToIntent": "joke",
  "topics": ["cooking"],
  "tones": ["dry"],
  "emotionalContext": [],
  "socialContext": ["casual"],
  "tags": ["pasta_cluster"],
  "enabled": true,
  "sortOrder": 13
}
```

## Optional gates

- `conditions`: same `ConditionNode` tree as dialogue acts  
- `minFamiliarity`: hide until relationship familiarity threshold  
- `outcomeTier`: bias selection when execution tier matches  
- `cooldownKey` / `isFallback`: repetition and last-resort retrieval  

Placeholders in `text`: `{actor_name}`, `{target_name}`, `{topic}`.