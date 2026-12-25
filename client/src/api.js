export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function readAnswer(response) {
  if (response.status === 204) return null;
  // Something in between, such as a proxy, may answer with a page instead.
  const data = await response.json().catch(() => null);
  if (response.ok && data) return data;
  throw new ApiError(data?.error ?? 'The hall is not answering properly.', response.status);
}

/** Sends a Blob as it is, and any other body as JSON. */
async function request(method, route, body) {
  const isFile = body instanceof Blob;
  let response;
  try {
    response = await fetch(route, {
      method,
      headers: body && { 'Content-Type': isFile ? body.type : 'application/json' },
      body: isFile ? body : body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Cannot reach the hall. Check your connection and try again.', 0);
  }
  return readAnswer(response);
}

export const api = {
  getSession: () => request('GET', '/api/session'),
  saveLook: (look) => request('PUT', '/api/session/look', look),
  markAchievementSeen: (id) => request('PUT', `/api/session/achievements/${id}/seen`),
  getProfile: (login) => request('GET', `/api/people/${encodeURIComponent(login)}`),
  signOut: () => request('POST', '/auth/sign-out'),
  getHall: () => request('GET', '/api/projects'),
  getProjectChoices: () => request('GET', '/api/projects/choices'),
  addProject: (project) => request('POST', '/api/projects', project),
  removeProject: (id) => request('DELETE', `/api/projects/${id}`),
  moveProject: (id, room) => request('PUT', `/api/projects/${id}/room`, { room }),
  editNote: (id, note) => request('PUT', `/api/projects/${id}/note`, { note }),
  refreshDetails: (id) => request('PUT', `/api/projects/${id}/details`),
  makeMainScreenshot: (projectId, id) =>
    request('PUT', `/api/projects/${projectId}/screenshots/${id}/main`),
  addScreenshot: (projectId, image) =>
    request('POST', `/api/projects/${projectId}/screenshots`, image),
  removeScreenshot: (projectId, id) =>
    request('DELETE', `/api/projects/${projectId}/screenshots/${id}`),
  reportProject: (id, report) => request('POST', `/api/projects/${id}/reports`, report),
  getComments: (projectId, limit) =>
    request('GET', `/api/projects/${projectId}/comments?limit=${limit}`),
  addComment: (projectId, body) => request('POST', `/api/projects/${projectId}/comments`, { body }),
  removeComment: (id) => request('DELETE', `/api/comments/${id}`),
  reportComment: (id, report) => request('POST', `/api/comments/${id}/reports`, report),
  getNotifications: () => request('GET', '/api/notifications'),
  markNotificationsRead: (lastId) => request('PUT', '/api/notifications/read', { lastId }),
  getModeration: () => request('GET', '/api/moderation'),
  dismissCommentReports: (id) => request('DELETE', `/api/moderation/comments/${id}/reports`),
  dismissProjectReports: (id) => request('DELETE', `/api/moderation/projects/${id}/reports`),
  ban: (userId) => request('PUT', `/api/moderation/bans/${userId}`),
  unban: (userId) => request('DELETE', `/api/moderation/bans/${userId}`),
  visitProject: (id) => request('PUT', `/api/projects/${id}/visit`),
  like: (id) => request('PUT', `/api/projects/${id}/like`),
  unlike: (id) => request('DELETE', `/api/projects/${id}/like`),
};
