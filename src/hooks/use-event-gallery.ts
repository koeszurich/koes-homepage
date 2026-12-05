import { useLocation, useNavigate } from 'react-router-dom';

// Keep the original gallery's shareable URLs and zero-based photo numbers.
export function useEventGallery() {
  const location = useLocation();
  const navigate = useNavigate();
  const match = /^#fotos\/([^/]+)(?:\/(\d+))?$/.exec(location.hash);
  let eventName: string | undefined;
  if (match) {
    try {
      eventName = decodeURIComponent(match[1]);
    } catch {
      // Ignore malformed links just like other homepage anchors.
    }
  }
  const photoIndex = match?.[2] === undefined ? null : Number(match[2]);
  const eventHash = (name: string) => '#fotos/' + encodeURIComponent(name);
  const go = (hash: string, state: unknown, replace = false) =>
    navigate({ pathname: location.pathname, search: location.search, hash }, { state, replace });

  return {
    eventName,
    photoIndex,
    openEvent(name: string) {
      go(eventHash(name), { fromEventCard: true });
    },
    openPhoto(index: number) {
      if (eventName) go(eventHash(eventName) + '/' + index, {
        ...location.state,
        fromPhotoGrid: photoIndex === null || location.state?.fromPhotoGrid,
      }, photoIndex !== null);
    },
    closePhoto() {
      if (location.state?.fromPhotoGrid) navigate(-1);
      else if (eventName) go(eventHash(eventName), null, true);
    },
    closeEvent() {
      if (location.state?.fromEventCard) navigate(-1);
      else go('', null, true);
    },
  };
}
