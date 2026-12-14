import { jsonResponse } from '../_lib/http';
import type { PagesFunctionHandler } from '../_lib/types';

export const onRequestGet: PagesFunctionHandler = async ({ env }) => {
  const countRow = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM users`).first<{ cnt: number }>();
  const school = await env.DB.prepare(`SELECT id, name, stream FROM schools LIMIT 1`).first<{
    id: string;
    name: string;
    stream: string;
  }>();

  return jsonResponse({
    initialized: (countRow?.cnt ?? 0) > 0,
    schoolName: school?.name || 'מסע בארץ לשון הקודש',
    stream: school?.stream || 'תתמ"ד',
  });
};
