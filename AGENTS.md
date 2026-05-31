# Immich Astrophotography Kiosk

This is a read-only museum kiosk web app using Immich as the backend image source.

## Goals
- Visitors can browse astrophotography images.
- Visitors can search, pan, and zoom images.
- Visitors cannot upload, delete, administer, or access filesystem/system resources.
- Immich is the source of images and metadata.

## Development
- Use safe read-only Immich API access.
- Do not hard-code secrets.
- Keep kiosk UI simple and touch-friendly.
- Prefer pagination or virtualized browsing for hundreds of images.
- Preserve security boundaries.
