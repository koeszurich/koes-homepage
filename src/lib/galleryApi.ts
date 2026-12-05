const apiBase = (import.meta.env.VITE_GALLERY_API_URL ?? (import.meta.env.DEV ? '' : 'https://api.koes.ch')).replace(/\/$/, '');

export interface GalleryImage {
  id: string;
  width: number;
  height: number;
  description?: string | null;
  thumbnail: { spec_version: number };
}

export interface ClubEvent {
  id: string;
  name: string;
  display_name: string;
  date: string;
  time: string | null;
  end_time: string | null;
  location: string | null;
  location_url: string | null;
  description: string | null;
  ticket_price: string | null;
  ticket_url: string | null;
  announcement_image: GalleryImage | null;
  image_count: number;
}

async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(apiBase + path, { signal });
  if (!response.ok) throw new Error(`Gallery returned ${response.status}`);
  return response.json();
}

export async function listEvents(signal?: AbortSignal) {
  return (await get<{ events: ClubEvent[] }>('/gallery/events', signal)).events;
}

export async function eventPhotos(name: string, signal?: AbortSignal) {
  return (await get<{ images: GalleryImage[] }>(`/gallery/events/${encodeURIComponent(name)}/images`, signal)).images;
}

export function imageUrl(image: GalleryImage) {
  return `${apiBase}/gallery/images/${image.id}`;
}

export function thumbnailUrl(image: GalleryImage) {
  return imageUrl(image) + `/thumbnail?v=${image.thumbnail.spec_version}`;
}
