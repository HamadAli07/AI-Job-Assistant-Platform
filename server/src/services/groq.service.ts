import Groq from 'groq-sdk';
import { env } from '../config/env';

const client = new Groq({ apiKey: env.GROQ_API_KEY });

export async function generate(prompt: string, temperature = 0.6): Promise<string> {
  const completion = await client.chat.completions.create({
    model: env.GROQ_MODEL,
    temperature,
    max_tokens: 1024,
    messages: [{ role: 'user', content: prompt }],
  });

  return (completion.choices[0]?.message?.content ?? '').trim();
}
