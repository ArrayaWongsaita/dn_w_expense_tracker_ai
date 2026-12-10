'use server';

import { getAccessToken } from '@/lib/session';

export async function getSocketTokenAction(): Promise<string | null> {
  return (await getAccessToken()) ?? null;
}
