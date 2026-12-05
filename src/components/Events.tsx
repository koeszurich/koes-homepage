import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Camera, MapPin, Ticket } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';
import { type ClubEvent, listEvents, imageUrl, thumbnailUrl } from '@/lib/galleryApi';
import { formatAlbumDate } from '@/lib/utils';
import { EventPhotoGallery } from './EventPhotoGallery';
import { useEventGallery } from '@/hooks/use-event-gallery';

const batchSize = 6;
const zurichClock = new Intl.DateTimeFormat('sv-SE', {
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  hourCycle: 'h23', timeZone: 'Europe/Zurich',
});

function EventDate({ event, detail = false }: { event: ClubEvent; detail?: boolean }) {
  return <time dateTime={event.time ? event.date + 'T' + event.time : event.date}
    className="block text-sm font-medium text-koes-red">
    {formatAlbumDate(event.date)}{event.time && ' · ' + event.time}
    {detail && event.end_time && '–' + event.end_time}
  </time>;
}

function EventDetails({ event, showTickets, gallery, restoreFocus }: {
  event: ClubEvent;
  showTickets: boolean;
  gallery: ReturnType<typeof useEventGallery>;
  restoreFocus: () => void;
}) {
  return (
    <DialogContent onCloseAutoFocus={e => { e.preventDefault(); restoreFocus(); }} className="max-h-[92dvh] w-[calc(100%-1rem)] max-w-[60rem] sm:w-[calc(100%-2rem)] gap-0 overflow-y-auto border-0 p-0"
      {...(!event.description ? { 'aria-describedby': undefined } : {})}>
      <div className="grid sm:grid-cols-[11fr_9fr]">
        <div className="flex items-center justify-center bg-gray-50">
          {event.announcement_image ? <img src={imageUrl(event.announcement_image)} alt={event.display_name} width={event.announcement_image.width} height={event.announcement_image.height}
            className="max-h-[44dvh] w-full object-contain sm:max-h-[max(20rem,74dvh)]" /> : <span className="aspect-[17/21] w-full bg-gray-100" />}
        </div>
        <div className="flex min-h-0 min-w-0 flex-col gap-3 p-4 sm:p-5 sm:[contain:size] lg:gap-4 lg:p-7">
          <DialogTitle className="shrink-0 pr-5 text-xl font-bold leading-tight text-koes-dark">{event.display_name}</DialogTitle>
          {event.description && <DialogDescription tabIndex={0} aria-label="Veranstaltungsbeschreibung"
            className="min-h-0 max-h-[20dvh] overflow-y-auto overscroll-contain whitespace-pre-wrap break-words pr-2 leading-relaxed text-gray-700 focus-visible:outline-koes-red sm:max-h-none">
            {event.description}
          </DialogDescription>}
          <div className="mt-auto shrink-0 space-y-2 border-t pt-3">
            <EventDate event={event} detail />
            {event.location && <p className="flex items-start gap-1.5 text-sm text-gray-600">
              <MapPin size={16} className="mt-0.5 shrink-0" />{event.location_url ? <a className="underline" href={event.location_url} target="_blank" rel="noreferrer">{event.location}</a> : event.location}
            </p>}
            {showTickets && event.ticket_price && <p className="text-sm text-gray-600">{event.ticket_price}</p>}
            {showTickets && event.ticket_url && <Button asChild size="sm">
              <a href={event.ticket_url} target="_blank" rel="noreferrer"><Ticket />Tickets</a>
            </Button>}
          </div>
        </div>
      </div>
      {(event.image_count > 0 || gallery.photoIndex !== null) &&
        <EventPhotoGallery event={event} photoIndex={gallery.photoIndex} openPhoto={gallery.openPhoto} closePhoto={gallery.closePhoto} />}
    </DialogContent>
  );
}

type OpenEvent = (event: ClubEvent, button: HTMLButtonElement) => void;

function EventCard({ event, hasPhotos, openEvent }: { event: ClubEvent; hasPhotos: boolean; openEvent: OpenEvent }) {
  return (
    <Card className="overflow-hidden border-0 shadow-md">
      <button type="button" aria-haspopup="dialog" onClick={e => openEvent(event, e.currentTarget)}
        className="block w-full text-left focus-visible:outline-koes-red">
        <span className="relative block">
          {event.announcement_image ? <img src={thumbnailUrl(event.announcement_image)} alt="" loading="lazy" width={event.announcement_image.width} height={event.announcement_image.height}
            className="aspect-[17/21] w-full bg-gray-100 object-cover" /> : <span className="block aspect-[17/21] w-full bg-gray-100" />}
          {hasPhotos && <span className="absolute right-3 top-3 inline-flex items-center gap-2 rounded-md bg-koes-red px-3 py-2 text-sm font-bold leading-none text-white shadow-md ring-2 ring-white">
            <Camera size={20} aria-hidden="true" /> Mit Fotos
          </span>}
        </span>
        <span className="flex h-36 flex-col gap-1 overflow-hidden p-4">
          <EventDate event={event} />
          <span className="line-clamp-2 text-lg font-bold leading-6 text-koes-dark">{event.display_name}</span>
          {event.location && <span className="flex items-start gap-1.5 text-sm leading-5 text-gray-600">
            <MapPin size={15} className="mt-0.5 shrink-0" /><span className="line-clamp-2">{event.location}</span>
          </span>}
        </span>
      </button>
    </Card>
  );
}

function EventGrid({ items, past = false, openEvent }: { items: ClubEvent[]; past?: boolean; openEvent: OpenEvent }) {
  const [limit, setLimit] = useState(batchSize);
  return <>
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 md:grid-cols-2 min-[1152px]:grid-cols-3">
      {items.slice(0, limit).map(event => (
        <EventCard key={event.id} event={event} openEvent={openEvent} hasPhotos={past && event.image_count > 0} />
      ))}
    </div>
    {limit < items.length && <Button variant="outline" className="mt-8"
      onClick={() => setLimit(count => count + batchSize)}>Mehr anzeigen</Button>}
  </>;
}

export default function Events() {
  const { data: events = [], isPending, isError, refetch } = useQuery({
    queryKey: ['gallery', 'events'], queryFn: ({ signal }) => listEvents(signal),
  });
  const gallery = useEventGallery();
  const opener = useRef<HTMLButtonElement>(null);
  const selected = events.find(event => event.name === gallery.eventName);
  const openEvent: OpenEvent = (event, button) => {
    opener.current = button;
    gallery.openEvent(event.name);
  };
  const now = zurichClock.format(new Date());
  const start = (event: ClubEvent) => event.date + ' ' + (event.time ?? '00:00');
  const isUpcoming = (event: ClubEvent) => event.date + ' ' + (event.end_time ?? event.time ?? '23:59') >= now;
  const upcoming = events.filter(isUpcoming).sort((a, b) => start(a).localeCompare(start(b)));
  const history = events.filter(event => !isUpcoming(event)).sort((a, b) => start(b).localeCompare(start(a)));

  return <>
    <section id="events" className="section-padding section-events bg-gray-50">
      <div className="container mx-auto text-center">
        <h2 className="section-title">Kommende Events</h2>
        {isPending ? <p role="status">Events werden geladen …</p> : isError ? <p role="alert">Events konnten nicht geladen werden. <Button variant="link" onClick={() => void refetch()}>Erneut versuchen</Button></p> : upcoming.length ? <EventGrid items={upcoming} openEvent={openEvent} /> : <p className="text-gray-600">Neue Termine folgen.</p>}
      </div>
    </section>
    <section id="vergangene-events" className="section-padding section-events bg-white">
      <div className="container mx-auto text-center">
        <h2 className="section-title">Vergangene Events</h2>
        <EventGrid items={history} openEvent={openEvent} past />
      </div>
    </section>
    <Dialog open={!!gallery.eventName} onOpenChange={open => { if (!open) gallery.closeEvent(); }}>
      {selected ? <EventDetails key={selected.id} event={selected} showTickets={isUpcoming(selected)} gallery={gallery} restoreFocus={() => opener.current?.focus({ preventScroll: true })} /> :
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Event</DialogTitle>
          {isError ? <p role="alert">Event konnte nicht geladen werden. <Button variant="link" onClick={() => void refetch()}>Erneut versuchen</Button></p> :
            <p role="status">{isPending ? 'Event wird geladen …' : 'Dieses Event ist nicht verfügbar.'}</p>}
        </DialogContent>}
    </Dialog>
  </>;
}
