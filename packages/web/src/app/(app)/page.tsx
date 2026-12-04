import type { Metadata } from 'next';
import { Projects } from './projects/projects';

export const metadata: Metadata = { title: 'My videos' };

export default function HomePage() {
  return <Projects />;
}
