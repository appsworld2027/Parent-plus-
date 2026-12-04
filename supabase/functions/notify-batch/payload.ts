// Content-free push: the notification never carries a batch name, child name or coach text.
export function pushPayload(): { title: string; body: string; url: string } {
  return { title: 'Parent Plus', body: 'New update from your coach', url: '/parent' };
}
