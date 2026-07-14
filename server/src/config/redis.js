import Redis from 'ioredis';

let client;

export function getRedis() {
  if (!client) {
    const host = process.env.REDIS_HOST || '127.0.0.1';
    const port = Number(process.env.REDIS_PORT) || 6379;
    const password = process.env.REDIS_PASSWORD || undefined;

    client = new Redis({
      host,
      port,
      password,
      retryStrategy: (times) => Math.min(times * 500, 5000),
      maxRetriesPerRequest: 3,
    });

    client.on('connect', () => console.log(`🍃 Redis connected: ${host}:${port}`));
    client.on('error', (err) => console.warn(`Redis error: ${err.message}`));
  }
  return client;
}
