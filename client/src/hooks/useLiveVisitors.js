import { useCallback, useEffect, useRef, useState } from 'react';
import { createLiveConnection } from '../live/live-connection.js';

// Spreads out the requests when many people hear about the same change.
const MAX_REFRESH_DELAY_MS = 500;

/** Shows other people in the hall and shows us to them. `refreshHall` runs when it changes. */
export function useLiveVisitors(game, session, refreshHall) {
  const connectionRef = useRef(null);
  const [visitorCount, setVisitorCount] = useState(null); // null while not connected
  const { isLoaded } = session;
  const login = session.user?.login;

  // `login` is a dependency because signing in or out changes the name others see.
  useEffect(() => {
    if (!game || !isLoaded) return undefined;
    let refreshTimer;
    const connection = createLiveConnection({
      getState: game.getPlayerState,
      onUpdate: (update) => setVisitorCount(game.updateOthers(update) + 1),
      onHallChange() {
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(
          // A missed refresh is harmless: the regular one catches up.
          () => refreshHall().catch(() => {}),
          Math.random() * MAX_REFRESH_DELAY_MS,
        );
      },
      onDisconnect() {
        game.clearOthers();
        setVisitorCount(null);
      },
    });
    connectionRef.current = connection;
    return () => {
      clearTimeout(refreshTimer);
      connection.close();
      connectionRef.current = null;
    };
  }, [game, isLoaded, login, refreshHall]);

  const sendEmote = useCallback(
    (emote) => {
      game?.showEmote(emote);
      connectionRef.current?.sendEmote(emote);
    },
    [game],
  );

  return { visitorCount, sendEmote };
}
