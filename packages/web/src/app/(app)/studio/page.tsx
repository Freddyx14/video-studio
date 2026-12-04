import type { Metadata } from 'next';
import { Studio } from './studio';

export const metadata: Metadata = { title: 'Brand Studio' };

export default function StudioPage() {
  return <Studio />;
}
