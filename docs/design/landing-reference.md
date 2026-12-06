# Pocket landing reference

Reference: https://yandex.ru/project/eda/partners/main

The landing follows the requested reference layout, typography, responsive breakpoints and motion. Brand colours are scoped in `apps/vendor/app/landing.module.css`. The source artwork is recoloured at render time. Product copy and the pilot request form are Pocket-specific. The collage uses existing local demo screenshots.

## Reference assets

The page no longer uses these files and they are not in the repository; the list only records their sources.

- `delivery.png`: https://avatars.mds.yandex.net/get-lpc/1531919/e31aba50-3c78-4345-8b45-5c1468bdf41a/orig
- `reservation.png`: https://avatars.mds.yandex.net/get-lpc/10704932/7b4a5886-d9b6-4701-af29-1c00e1d3d864/orig
- `headset.png`: https://avatars.mds.yandex.net/get-lpc/10116223/f8ad873c-e18e-4baf-8824-60a323ab9b47/orig
- `help.png`: https://avatars.mds.yandex.net/get-lpc/12602567/418e1211-fe6a-4be3-adc1-7bf953d39104/orig
- `school.png`: https://avatars.mds.yandex.net/get-lpc/10116223/cb5266bb-3a7c-487c-b4ca-a6f2decb5568/orig
- `laptop.png`: https://avatars.mds.yandex.net/get-lpc/16904900/98feda47-af82-4991-b405-43d7981d2473/orig
- `voice.png`: https://avatars.mds.yandex.net/get-lpc/14837328/0bf52f2e-e31a-437e-9295-e226575ae30a/orig
- `cube.png`: https://avatars.mds.yandex.net/get-lpc/16904900/b0a5d587-c277-4207-8914-d9e5a56974b0/orig
- `bird.png`: https://avatars.mds.yandex.net/get-lpc/14837328/5ba3f707-1761-4f02-adfd-3db943ba29be/orig
- `spiral.png`: https://avatars.mds.yandex.net/get-lpc/16904900/d46d0630-f14d-45a6-9c07-0bc1389acd19/orig
- `hero.mp4` (not used: the first screen has drawn app cards, see landing-hero.tsx, for now): https://lpc-ext.s3.yandex.net/ADS%20%D1%81%D0%BF%D0%B5%D1%86%D0%BF%D1%80%D0%BE%D0%B5%D0%BA%D1%82%D1%8B/%D1%80%D0%B0%D0%B7%D0%B2%D0%BE%D0%B4%D1%8F%D1%89%D0%B0%D1%8F%20%D0%B12%D0%B1/roverdesk.mp4
- `text-geo-regular.woff2`: https://yastatic.net/s3/home/fonts/ys/4/text-geo-regular.woff2
- `text-geo-medium.woff2`: https://yastatic.net/s3/home/fonts/ys/4/text-geo-medium.woff2
- `text-geo-bold.woff2`: https://yastatic.net/s3/home/fonts/ys/4/text-geo-bold.woff2
- `text-regular.woff2`: https://yastatic.net/s3/home/fonts/ys/4/text-regular.woff2

Mobile artwork variants use the corresponding mobile assets from the same reference.

## Motion

- Full-height intro; its app cards rise in once; viewport-triggered section reveals.
- Desktop service cards lift 20 px and illustrations scale to 1.05 on hover.
- Desktop steps pin for a 250dvh section; the line and steps activate with scroll progress.
- Header hides on downward scrolling, returns on upward scrolling, and gains a blurred background.
- Team illustrations shift and rotate on hover.
- Reduced motion disables entrances, hover transitions, sticky scroll sequences and autoplay.

The callback block is a pilot request form (`landing-form.tsx`): try the pilot or be contacted, through Telegram, WhatsApp or e-mail. It posts to `POST /api/v1/public/pilot-requests`; stored requests are encrypted and read with `docker compose exec backend /app/pocket-leads`.
