// A weekly Reddit roundup's id comes from its dates, so the same week can't go
// on the site twice, whichever script drafted it.
import { createHash } from 'node:crypto';

export const roundupId = (from, to) => createHash('sha1').update(`reddit-london-period-${from}_${to}`).digest('hex').slice(0, 10);
