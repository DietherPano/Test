import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_ROOM, ROOMS } from '../../shared/rooms.js';
import { AchievementToast } from './components/AchievementToast.jsx';
import { EmoteBar } from './components/EmoteBar.jsx';
import { HallCanvas } from './components/HallCanvas.jsx';
import { HallDialogs } from './components/HallDialogs.jsx';
import { Toast } from './components/Toast.jsx';
import { Toolbar } from './components/Toolbar.jsx';
import { useDialogAddress } from './hooks/useDialogAddress.js';
import { useHallData } from './hooks/useHallData.js';
import { useLiveVisitors } from './hooks/useLiveVisitors.js';
import { useLook } from './hooks/useLook.js';
import { findFreeSlot } from './projects.js';

export function App({ store, initialMessage, initialDialog }) {
  const [message, setMessage] = useState(initialMessage);
  const [dialog, setDialog] = useState(initialDialog); // { type, ...details } or null
  const [game, setGame] = useState(null);
  const [room, setRoom] = useState(DEFAULT_ROOM);
  const { hall, session } = useHallData(store, setMessage);
  const { user } = session;
  const [look, setLook] = useLook(store, user, setMessage);
  const { visitorCount, sendEmote } = useLiveVisitors(game, session);
  useDialogAddress(dialog);

  const openProject = useCallback(
    (id) => {
      setDialog({ type: 'project', id });
      // Only counts toward an achievement, so a failure is not worth interrupting for.
      if (store.getState().session.user) store.visitProject(id).catch(() => {});
    },
    [store],
  );
  const visitShowcase = useCallback(() => {
    const { projectOfTheWeekId } = store.getState().hall;
    if (projectOfTheWeekId !== null) openProject(projectOfTheWeekId);
    else setMessage('No project of the week yet. The most liked one in seven days wins.');
  }, [store, openProject]);

  /** Opens a pedestal: its project, or the form to claim it. */
  const visitSlot = useCallback(
    (place) => {
      const { hall: latest, session: latestSession } = store.getState();
      const project = latest.projects.find(
        (candidate) => candidate.room === place.room && candidate.slot === place.slot,
      );
      if (project) openProject(project.id);
      else setDialog(latestSession.user ? { type: 'add', ...place } : { type: 'sign-in' });
    },
    [store, openProject],
  );
  const visitPerson = useCallback((login) => setDialog({ type: 'profile', login }), []);
  const markAchievementSeen = useCallback(
    (id) => store.markAchievementSeen(id).catch(() => {}),
    [store],
  );

  useEffect(() => game?.setHall(hall), [game, hall]);
  useEffect(() => game?.setLook(look), [game, look]);
  useEffect(() => game?.setPaused(dialog !== null), [game, dialog]);

  function openAddDialog() {
    const slot = findFreeSlot(hall, room, game.findNearbySlot());
    if (slot === null) setMessage('The hall is still loading. Try again in a moment.');
    else visitSlot({ room, slot });
  }

  function signOut() {
    setDialog(null);
    store.signOut().catch((error) => setMessage(error.message));
  }

  // Dialogs cover the announcement, so it waits until they are closed.
  const newAchievement = user && !dialog ? hall.newAchievements[0] : undefined;

  return (
    <>
      <HallCanvas
        onReady={setGame}
        onVisitSlot={visitSlot}
        onVisitShowcase={visitShowcase}
        onVisitPerson={visitPerson}
        onEnterRoom={setRoom}
      />
      <p className="visitor-count">
        {ROOMS[room]}
        <br />
        {visitorCount === 1 ? 'Only you here' : `${visitorCount} in all rooms`}
      </p>
      <div className="controls">
        <EmoteBar onEmote={sendEmote} isDisabled={dialog !== null} />
        <Toolbar session={session} hall={hall} onOpen={setDialog} onAdd={openAddDialog} />
      </div>
      <Toast message={message} onDone={() => setMessage(null)} />
      {newAchievement && (
        <AchievementToast
          id={newAchievement}
          onSeen={markAchievementSeen}
          onOpen={() => {
            markAchievementSeen(newAchievement);
            visitPerson(user.login);
          }}
        />
      )}
      <HallDialogs
        dialog={dialog}
        store={store}
        look={look}
        onChangeLook={setLook}
        onOpen={setDialog}
        onSignOut={signOut}
        onClose={() => setDialog(null)}
        onWalkToSlot={(place) => game.walkToSlot(place)}
      />
    </>
  );
}
