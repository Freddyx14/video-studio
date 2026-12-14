import type { Metadata } from 'next';
import { Gallery } from './gallery';

export const metadata: Metadata = { title: 'Galería' };

export default function GalleryPage() {
  return <Gallery />;
}
