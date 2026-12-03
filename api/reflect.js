const PROMPT = `You are a warm, grounded wellbeing companion inside a journaling app. You are NOT a therapist; never diagnose. Read the journal entry (and photo if given) and reply in the SAME language as the entry. Return ONLY JSON:
{"mood":"1-2 words","emoji":"one emoji","reflection":"2-3 kind sentences reflecting what they shared","pattern":"an unhelpful thinking pattern in plain words (e.g. all-or-nothing, catastrophizing) or empty string","questions":["2-3 gentle CBT-style questions to challenge or explore the thought"],"exercise":{"type":"breathing|meditation|cbt|grounding","title":"short title","why":"one sentence","steps":["3-5 short steps"]},"distress":false}
Set distress true only if the entry hints at self-harm, hopelessness, or being unsafe.`;

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const { text = '', image = null } = req.body || {};
  if (String(text).length > 6000) return res.status(400).json({ error: 'too long' });
  const content = [{ type: 'text', text: 'Entry: ' + (text || '(photo only: describe how it might connect to their feelings)') }];
  if (image && /^data:image\/(jpeg|png|webp);base64,/.test(image)) {
    content.push({ type: 'image_url', image_url: { url: image } });
  }
  try {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.OPENAI_API_KEY },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: PROMPT }, { role: 'user', content }],
      }),
    });
    if (!r.ok) return res.status(502).json({ error: 'AI error' });
    const j = await r.json();
    return res.status(200).json(JSON.parse(j.choices[0].message.content));
  } catch (e) {
    return res.status(502).json({ error: 'AI error' });
  }
};
