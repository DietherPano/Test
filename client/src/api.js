export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(method, route, body) {
  let response;
  try {
    response = await fetch(route, {
      method,
      headers: body && { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Cannot reach the hall. Check your connection and try again.', 0);
  }
  if (response.status === 204) return null;
  const data = await response.json();
  if (!response.ok) throw new ApiError(data.error, response.status);
  return data;
}

export const api = {
  getSession: () => request('GET', '/api/session'),
  signOut: () => request('POST', '/auth/sign-out'),
  getHall: () => request('GET', '/api/projects'),
  addProject: (project) => request('POST', '/api/projects', project),
  removeProject: (id) => request('DELETE', `/api/projects/${id}`),
  like: (id) => request('PUT', `/api/projects/${id}/like`),
  unlike: (id) => request('DELETE', `/api/projects/${id}/like`),
};
