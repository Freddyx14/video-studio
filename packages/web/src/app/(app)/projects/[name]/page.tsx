import { ProjectView } from './project-view';

export default async function ProjectPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  return <ProjectView name={name} />;
}
