// What people can earn, in the order it is shown. The server decides when each one is earned.
// Ids are stored in the database, so never rename one.

export const ACHIEVEMENTS = [
  { id: 'on-display', name: 'On Display', description: 'Add your first project' },
  { id: 'curator', name: 'Curator', description: 'Have 3 projects in the hall' },
  { id: 'first-fan', name: 'First Fan', description: 'Get a like from someone else' },
  { id: 'crowd-favorite', name: 'Crowd Favorite', description: 'Get 10 likes from other people' },
  { id: 'supporter', name: 'Supporter', description: "Like 5 of other people's projects" },
  {
    id: 'grand-tour',
    name: 'Grand Tour',
    description: 'Open every project in the hall, once there are 5 by other people',
  },
];
