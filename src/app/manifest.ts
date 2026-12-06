import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'PantryPop',
    short_name: 'PantryPop',
    description: 'Suivi anti-gaspi de tes produits ouverts et dates courtes',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#146E67',
    icons: [
      {
        src: '/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}