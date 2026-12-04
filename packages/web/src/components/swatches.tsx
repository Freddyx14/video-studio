import { ColorSwatch, Group, Tooltip } from '@mantine/core';

export function Swatches({ colors, size = 18, max = 8 }: { colors: Record<string, string>; size?: number; max?: number }) {
  const entries = Object.entries(colors).slice(0, max);
  if (entries.length === 0) return null;
  return (
    <Group gap={4} wrap="nowrap">
      {entries.map(([name, value]) => (
        <Tooltip key={name} label={`${name} ${value}`} withArrow>
          <ColorSwatch color={value} size={size} withShadow={false} style={{ border: '1px solid var(--cs-line)' }} />
        </Tooltip>
      ))}
    </Group>
  );
}
