-- Prompt 7.2 follow-up: attach the moments_state bridge sanitizer so direct client writes are normalized back to authoritative progression data.

drop trigger if exists moments_state_sanitize_bridge on public.moments_state;

create trigger moments_state_sanitize_bridge
before insert or update on public.moments_state
for each row execute function public.sanitize_moments_state_bridge();
