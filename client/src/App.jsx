import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_ROOM, ROOMS } from '../../shared/rooms.js';
import { AchievementToast } from './components/AchievementToast.jsx';
import { EmoteBar } from './components/EmoteBar.jsx';
import { HallCanvas } from './components/HallCanvas.jsx';
import { HallDialogs } from './components/HallDialogs.jsx';
import { HallMenu } from './components/HallMenu.jsx';
import { HallStatus } from './components/HallStatus.jsx';
import { Toast } from './components/Toast.jsx';
import { Toolbar } from './components/Toolbar.jsx';
import { TourBar } from './components/TourBar.jsx';
import { useDialogAddress } from './hooks/useDialogAddress.js';
import { useHallData } from './hooks/useHallData.js';
import { useLiveVisitors } from './hooks/useLiveVisitors.js';
import { useLook } from './hooks/useLook.js';
import { useTour } from './hooks/useTour.js';
import { ADD_PATH } from './projects.js';

const SIGN_IN_TO_ADD = { type: 'sign-in', returnTo: ADD_PATH };

function describeVisitors(count) {
  if (count === null) return 'Connecting…';
  return count === 1 ? 'Only you here' : `${count} in all rooms`;
}

export function App({ store, sound, initialMessage, initialDialog }) {
  const [message, setMessage] = useState(initialMessage);
  const [dialog, setDialog] = useState(initialDialog); // { type, ...details } or null
  const [game, setGame] = useState(null);
  const [room, setRoom] = useState(DEFAULT_ROOM);
  const { hall, session, problem, isLoaded } = useHallData(store);
  const { user } = session;
  const [look, setLook] = useLook(store, user, setMessage);
  const { visitorCount, sendEmote } = useLiveVisitors(game, session, store.refreshHall);
  const tour = useTour(game, hall.projects);
  useDialogAddress(dialog, () => setDialog(null));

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
      else setDialog(latestSession.user ? { type: 'add', ...place } : SIGN_IN_TO_ADD);
    },
    [store, openProject],
  );
  const visitPerson = useCallback((login) => setDialog({ type: 'profile', login }), []);
  const markAchievementSeen = useCallback(
    (id) => store.markAchievementSeen(id).catch(() => {}),
    [store],
  );

  useEffect(() => game?.setHall(hall), [game, hall]);
  // Someone who came for one project starts beside it.
  const firstProjectId = initialDialog?.type === 'project' ? initialDialog.id : null;
  useEffect(() => {
    if (!game || !isLoaded || firstProjectId === null) return;
    const { projects } = store.getState().hall;
    const project = projects.find(({ id }) => id === firstProjectId);
    if (project) game.placeAt(project);
  }, [game, isLoaded, firstProjectId, store]);
  useEffect(() => game?.setLook(look), [game, look]);
  useEffect(() => game?.setPaused(dialog !== null), [game, dialog]);

  // Dialogs cover the announcement, so it waits until they are closed.
  const newAchievement = user && !dialog ? hall.newAchievements[0] : undefined;
  useEffect(() => {
    if (newAchievement) sound.play('achievement');
  }, [sound, newAchievement]);

  const isDialogOpen = dialog !== null;
  const closeDialog = () => setDialog(null);

  function startTour() {
    closeDialog();
    if (hall.projects.length > 0) tour.start();
    else setMessage('There are no projects to see yet. Add the first one!');
  }

  function openAddDialog() {
    // The form picks another stand if this one is taken.
    setDialog(user ? { type: 'add', room, slot: game.findNearbySlot() } : SIGN_IN_TO_ADD);
  }

  function signOut() {
    setDialog(null);
    store.signOut().catch((error) => setMessage(error.message));
  }

  function greet(emote) {
    sendEmote(emote);
    sound.play('emote');
  }

  return (
    <>
      <HallCanvas
        onReady={setGame}
        onVisitSlot={visitSlot}
        onVisitShowcase={visitShowcase}
        onVisitPerson={visitPerson}
        onEnterRoom={setRoom}
        onSound={sound.play}
      />
      {isLoaded ? (
        <>
          <HallMenu
            sound={sound}
            isDisabled={isDialogOpen}
            onOpenMap={() => setDialog({ type: 'map' })}
            onStartTour={startTour}
            onOpenHelp={() => setDialog({ type: 'welcome' })}
          />
          <p className="visitor-count">
            {ROOMS[room]}
            <br />
            {describeVisitors(visitorCount)}
          </p>
          <div className="controls">
            {tour.stop ? (
              <TourBar stop={tour.stop} onMove={tour.move} onOpen={openProject} onEnd={tour.end} />
            ) : (
              <>
                <EmoteBar onEmote={greet} isDisabled={isDialogOpen} />
                <Toolbar session={session} hall={hall} onOpen={setDialog} onAdd={openAddDialog} />
              </>
            )}
          </div>
        </>
      ) : (
        <HallStatus problem={problem} />
      )}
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
        dialog={isLoaded ? dialog : null}
        store={store}
        look={look}
        onChangeLook={setLook}
        onOpen={setDialog}
        onMessage={setMessage}
        onSignOut={signOut}
        onClose={closeDialog}
        room={room}
        countPeople={() => game.countPeople()}
        onGoToRoom={(id) => {
          closeDialog();
          game.goToRoom(id);
        }}
        onStartTour={startTour}
        onWalkToSlot={(place) => game.walkToSlot(place)}
      />
    </>
  );
}
