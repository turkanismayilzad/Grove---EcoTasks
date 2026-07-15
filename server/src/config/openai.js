import fs from 'fs';

const SECRET_FILE = '/mnt/secrets-store/openai-api-key';

function readApiKey() {
  try {
    if (fs.existsSync(SECRET_FILE)) {
      return fs.readFileSync(SECRET_FILE, 'utf8').trim();
    }
  } catch (err) {
    console.warn(`Failed to read Key Vault secret file: ${err.message}`);
  }
  return process.env.AZURE_OPENAI_API_KEY;
}

const ENDPOINT = process.env.AZURE_OPENAI_ENDPOINT; // e.g. https://grove-openai.openai.azure.com
const DEPLOYMENT = process.env.AZURE_OPENAI_DEPLOYMENT; // deployment name, not resource name
const API_VERSION = process.env.AZURE_OPENAI_API_VERSION || '2024-06-01';

export async function askOpenAI(messages) {
  const apiKey = readApiKey();
  if (!apiKey || !ENDPOINT || !DEPLOYMENT) {
    throw new Error('Azure OpenAI configuration is incomplete (check key/endpoint/deployment)');
  }

  const url = `${ENDPOINT}/openai/deployments/${DEPLOYMENT}/chat/completions?api-version=${API_VERSION}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': apiKey,
    },
    body: JSON.stringify({
      messages,
      max_completion_tokens: 2000,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Azure OpenAI error (${res.status}): ${text}`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? '';
}
