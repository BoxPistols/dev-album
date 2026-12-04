export function handleVitePreloadError(event: Event, reload: () => void): void {
  event.preventDefault();
  reload();
}
