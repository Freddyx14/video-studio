import { ThemeView } from './theme-view';

export default async function ThemePage({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  return <ThemeView slug={slug.map(decodeURIComponent).join('/')} />;
}
