import { createAvatar } from '@dicebear/core';
import * as notionists from '@dicebear/notionists';

export function buildNotionistsAvatarDataUri(seed: string): string {
  return createAvatar(notionists, {
    seed,
    backgroundColor: ['EFECE6', 'F3F1EC', 'E8E4DC', 'EAE8E3'],
    backgroundType: ['solid'],
  }).toDataUri();
}
