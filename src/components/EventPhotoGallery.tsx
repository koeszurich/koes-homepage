import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import * as Dialog from '@radix-ui/react-dialog';
import { ChevronLeft, ChevronRight, Loader2, X } from 'lucide-react';
import { type ClubEvent, type GalleryImage, eventPhotos, imageUrl, thumbnailUrl } from '@/lib/galleryApi';

function GridImage({ photo, index, onOpen }: { photo: GalleryImage; index: number; onOpen: () => void }) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  return (
    <button type="button" onClick={onOpen} aria-label={`Foto ${index + 1} öffnen`}
      className="relative aspect-square overflow-hidden rounded-lg group focus:outline-none focus:ring-2 focus:ring-koes-red bg-gray-100">
      {status === 'loading' && <span className="absolute inset-0 animate-pulse bg-gray-200" />}
      {status === 'error' && <span className="absolute inset-0 grid place-items-center text-sm">Vorschau fehlt</span>}
      <img src={thumbnailUrl(photo)} alt={photo.description ?? `Foto ${index + 1}`} loading="lazy"
        onLoad={() => setStatus('loaded')} onError={() => setStatus('error')}
        className={`h-full w-full object-cover transition-all duration-300 group-hover:scale-110 ${status === 'loaded' ? 'opacity-100' : 'opacity-0'}`} />
    </button>
  );
}

function OriginalPhoto({ photo, label }: { photo: GalleryImage; label: string }) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  return <>
    {status === 'loading' && <Loader2 aria-label="Foto wird geladen" className="absolute animate-spin text-white/60" size={40} />}
    {status === 'error' && <p role="status" className="text-white">Foto konnte nicht geladen werden.</p>}
    <img src={imageUrl(photo)} alt={photo.description ?? label} onLoad={() => setStatus('loaded')} onError={() => setStatus('error')}
      className={`max-w-[90vw] max-h-[90dvh] object-contain transition-opacity duration-200 ${status === 'loaded' ? 'opacity-100' : 'opacity-0'}`} />
  </>;
}

interface GalleryProps {
  event: ClubEvent;
  photoIndex: number | null;
  openPhoto: (index: number) => void;
  closePhoto: () => void;
}

export function EventPhotoGallery({ event, photoIndex, openPhoto, closePhoto }: GalleryProps) {
  const { data: photos = [], isPending, isError, refetch } = useQuery({
    queryKey: ['gallery', 'event-photos', event.name],
    queryFn: ({ signal }) => eventPhotos(event.name, signal),
    staleTime: Infinity,
  });
  const grid = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const selected = photoIndex === null ? undefined : photos[photoIndex];
  const previous = photoIndex !== null && photoIndex > 0;
  const next = photoIndex !== null && photoIndex < photos.length - 1;
  function step(direction: number) {
    if (photoIndex !== null && (direction < 0 ? previous : next)) openPhoto(photoIndex + direction);
  }

  if (isPending) return <p role="status" className="flex items-center justify-center gap-3 border-t p-5"><Loader2 className="animate-spin text-koes-red" />Fotos werden geladen …</p>;
  if (isError) return <p role="alert" className="border-t p-5">Fotos konnten nicht geladen werden. <button className="underline" onClick={() => void refetch()}>Erneut versuchen</button></p>;

  return <>
    {photoIndex !== null && !selected && <p role="status" className="border-t p-4">Dieses Foto ist nicht verfügbar. <button className="underline" onClick={closePhoto}>Zurück zum Event</button></p>}
    <div ref={grid} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 border-t p-3 sm:p-5 animate-in fade-in duration-300" aria-label="Fotos vom Event" role="group">
      {photos.map((photo, index) => <GridImage key={photo.id} photo={photo} index={index} onOpen={() => openPhoto(index)} />)}
    </div>
    <Dialog.Root open={!!selected} onOpenChange={open => { if (!open) closePhoto(); }}>
      {selected && photoIndex !== null && <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-black/95 animate-in fade-in duration-200" />
        <Dialog.Content aria-describedby={undefined}
          className="fixed inset-0 z-[61] flex items-center justify-center text-white focus:outline-none"
          onCloseAutoFocus={e => { e.preventDefault(); grid.current?.querySelectorAll('button')[photoIndex]?.focus({ preventScroll: true }); }}
          onClick={e => { if (e.target === e.currentTarget) closePhoto(); }}
          onKeyDown={e => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              e.preventDefault();
              step(e.key === 'ArrowLeft' ? -1 : 1);
            }
          }}
          onTouchStart={e => { touch.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }}
          onTouchCancel={() => { touch.current = null; }}
          onTouchEnd={e => {
            if (!touch.current) return;
            const dx = e.changedTouches[0].clientX - touch.current.x;
            const dy = e.changedTouches[0].clientY - touch.current.y;
            touch.current = null;
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
          }}>
          <Dialog.Title className="sr-only">{event.display_name} – Fotos</Dialog.Title>
          <Dialog.Close aria-label="Foto schließen" className="absolute right-4 top-4 z-10 rounded-full bg-black/30 p-2 text-white/80 hover:text-white"><X size={32} /></Dialog.Close>
          {previous && <button type="button" aria-label="Vorheriges Foto" className="absolute left-2 md:left-4 z-10 rounded-full bg-black/30 p-2 text-white/80 hover:text-white" onClick={() => step(-1)}><ChevronLeft size={32} /></button>}
          {next && <button type="button" aria-label="Nächstes Foto" className="absolute right-2 md:right-4 z-10 rounded-full bg-black/30 p-2 text-white/80 hover:text-white" onClick={() => step(1)}><ChevronRight size={32} /></button>}
          <OriginalPhoto key={selected.id} photo={selected} label={`Foto ${photoIndex + 1} von ${photos.length}`} />
          <div aria-live="polite" className="pointer-events-none absolute bottom-4 inset-x-4 flex items-center justify-center gap-2 text-sm text-white/80">
            <span className="truncate max-w-[60%]">{event.display_name}</span><span>{photoIndex + 1} / {photos.length}</span>
          </div>
        </Dialog.Content>
      </Dialog.Portal>}
    </Dialog.Root>
  </>;
}
