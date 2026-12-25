import { useCallback, useEffect, useRef, useState } from 'react';
import { createLiveConnection } from '../live/live-connection.js';

/** Shows other people in the hall and shows us to them. */
export function useLiveVisitors(game, session) {
  const connectionRef = useRef(null);
  const [visitorCount, setVisitorCount] = useState(1);
  const { isLoaded } = session;
  const login = session.user?.login;

  // `login` is a dependency because signing in or out changes the name others see.
  useEffect(() => {
    if (!game || !isLoaded) return undefined;
    const connection = createLiveConnection({
      getState: game.getPlayerState,
      onUpdate: (update) => setVisitorCount(game.updateOthers(update) + 1),
      onDisconnect() {
        game.clearOthers();
        setVisitorCount(1);
      },
    });
    connectionRef.current = connection;
    return () => {
      connection.close();
      connectionRef.current = null;
    };
  }, [game, isLoaded, login]);

  const sendEmote = useCallback(
    (emote) => {
      game?.showEmote(emote);
      connectionRef.current?.sendEmote(emote);
    },
    [game],
  );

  return { visitorCount, sendEmote };
}
