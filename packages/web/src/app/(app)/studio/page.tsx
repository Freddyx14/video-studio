import type { Metadata } from 'next';
import { Studio } from './studio';

export const metadata: Metadata = { title: 'Estudio de marca' };

export default function StudioPage() {
  return <Studio />;
}
