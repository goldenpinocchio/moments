-- Prompt 7.2 follow-up: attach the progression event trigger so RPC writes actually advance the authoritative snapshot.

drop trigger if exists progression_events_apply_snapshot on public.progression_events;

create trigger progression_events_apply_snapshot
after insert on public.progression_events
for each row execute function public.apply_progression_event_to_snapshot();
