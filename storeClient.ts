// واجهة صغيرة فوق طبقة التخزين
import * as Store from './store';
import type { AppState } from './types';

export { Store };

export function flushAfterPersist(s: AppState) {
  Store.persist(s);
  Store.flush().then((ok) => {
    if (!ok) console.warn('persist failed');
  });
}
