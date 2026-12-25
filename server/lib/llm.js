const SCHEMA = {
  name: 'design_brief',
  description: 'Program notes and rate guidance for an AEC coordination run.',
  input_schema: {
    type: 'object',
    properties: {
      notes: { type: 'array', items: { type: 'string' }, maxItems: 6 },
      rates: {
        type: 'object',
        properties: { multiplier: { type: 'number' } },
        required: ['multiplier']
      }
    },
    required: ['notes', 'rates']
  }
};

export async function planBrief(plan) {
  const fallback = {
    source: 'heuristic',
    rates: { multiplier: plan.rates?.multiplier ?? 1 },
    notes: [
      'Confirm retail frontage widths against the lease plan before issue.',
      'Plant room access must stay clear of the sprinkler main.',
      'Wet cores share a riser — keep the shaft continuous.'
    ]
  };

  if (!process.env.ANTHROPIC_API_KEY) return fallback;

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: process.env.CLAUDE_MODEL || 'claude-sonnet-4-5',
        max_tokens: 700,
        tools: [SCHEMA],
        tool_choice: { type: 'tool', name: 'design_brief' },
        messages: [{
          role: 'user',
          content: `Program brief for a ${plan.bbox.w} × ${plan.bbox.d} mm fit-out plate. Rooms: ${(plan.rooms || []).map((r) => `${r.name} (${r.program})`).join(', ')}. Give coordination risks and a regional rate multiplier.`
        }]
      })
    });
    if (!res.ok) return fallback;
    const data = await res.json();
    const tool = data.content?.find((c) => c.type === 'tool_use');
    if (!tool?.input?.notes) return fallback;
    return { source: 'claude', rates: tool.input.rates, notes: tool.input.notes };
  } catch {
    return fallback;
  }
}
