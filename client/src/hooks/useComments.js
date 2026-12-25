import { useEffect, useState } from 'react';
import { COMMENT_PAGE_SIZE, MAX_COMMENTS_SHOWN } from '../../../shared/comments.js';
import { api } from '../api.js';

/** Loads a project's newest comments, and again whenever its number of comments changes. */
export function useComments({ id, commentCount }) {
  const [list, setList] = useState(null); // { comments, hasMore }, or null while loading
  const [error, setError] = useState('');
  const [limit, setLimit] = useState(COMMENT_PAGE_SIZE);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    api.getComments(id, limit).then(
      (result) => {
        if (!isCurrent) return;
        setList(result);
        setError('');
      },
      (problem) => isCurrent && setError(problem.message),
    );
    return () => {
      isCurrent = false;
    };
  }, [id, limit, commentCount, reloadCount]);

  return {
    comments: list?.comments ?? null,
    error,
    canShowMore: Boolean(list?.hasMore) && limit < MAX_COMMENTS_SHOWN,
    showMore: () => setLimit(Math.min(limit + COMMENT_PAGE_SIZE, MAX_COMMENTS_SHOWN)),
    reload: () => setReloadCount((count) => count + 1),
  };
}
