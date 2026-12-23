import { Button, createTheme, type MantineColorsTuple } from '@mantine/core';

// The course's brand (see globals.css, which holds the tokens and the rules Mantine's theme cannot express).
// The names stay Mantine's own, so `color="red"` and the rest keep working; the shades are the brand's.
const amber: MantineColorsTuple = ['#fff4e0', '#ffe8c2', '#ffd996', '#ffca69', '#ffbb45', '#ffb02f', '#ffa620', '#f09500', '#8a5200', '#5c3700'];
const stone: MantineColorsTuple = ['#f8f5ef', '#f1ece3', '#e6dfd3', '#d3cbbf', '#b7b1a9', '#8a847c', '#57524c', '#3b3938', '#1b1a1a', '#0c0b0c'];
const danger: MantineColorsTuple = ['#fbeee8', '#f5d9cd', '#e9b29d', '#db8a6b', '#c4623e', '#a8431d', '#8a2a0a', '#752206', '#5f1b04', '#471302'];

export const theme = createTheme({
  colors: { amber, gray: stone, red: danger, yellow: amber, green: stone, blue: stone },
  primaryColor: 'amber',
  primaryShade: 6,
  black: '#0c0b0c',
  white: '#ffffff',
  fontFamily: '"Archivo", system-ui, -apple-system, "Segoe UI", sans-serif',
  fontFamilyMonospace: '"Dash Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
  headings: { fontFamily: '"Archivo", system-ui, sans-serif', fontWeight: '800' },
  // Buttons and pills are fully round (globals.css), cards 16px, fields 10px.
  radius: { xs: '4px', sm: '8px', md: '10px', lg: '16px', xl: '999px' },
  defaultRadius: 'md',
  components: {
    // A notice that something went well is not an alarm: only errors (which pass red) get a colour.
    Notification: { defaultProps: { color: 'dark' } },
    // Named explicitly so the variant is in the markup, where globals.css dresses it.
    Button: Button.extend({ defaultProps: { variant: 'filled' } }),
    // Links are ink like the text around them, so the underline is what says they are links.
    Anchor: { defaultProps: { c: 'var(--cs-accent-text)', underline: 'always' } },
  },
});
