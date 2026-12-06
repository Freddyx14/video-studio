import { Button, createTheme, type MantineColorsTuple } from '@mantine/core';

// The open-source dashboard's "Soft Studio" look (contentskills/dashboard/theme-studio.css),
// so the hosted app and the local dashboard read as one product. The rules that
// Mantine's theme cannot express (the gradient button, borderless cards) are in globals.css.
const coral: MantineColorsTuple = ['#fff0f2', '#ffdde2', '#ffb9c3', '#fd93a2', '#f77186', '#f35a72', '#f0445e', '#d5324c', '#be2943', '#a61d38'];
const stone: MantineColorsTuple = ['#fafaf8', '#f4f3f0', '#eceae5', '#d9d6cf', '#a8a8ae', '#6e6e76', '#52525a', '#3f3f46', '#27272a', '#18181b'];
const danger: MantineColorsTuple = ['#ffeaef', '#ffd3dc', '#f9a4b6', '#f4728e', '#ef496c', '#ed2f57', '#d92650', '#c11a41', '#ad1139', '#98032f'];
const amber: MantineColorsTuple = ['#fff6e1', '#ffeccc', '#ffd89b', '#ffc264', '#ffb038', '#ffa41b', '#d97a00', '#c26c00', '#ad5f00', '#975000'];
const green: MantineColorsTuple = ['#e9fbef', '#dcfce7', '#b0f1c6', '#82e5a3', '#5bdc85', '#43d672', '#16a34a', '#15803d', '#116a32', '#0a5426'];
const pink: MantineColorsTuple = ['#fdf2f8', '#fce7f3', '#f8c4de', '#f39dc8', '#ee7db5', '#eb69a9', '#e2367a', '#be185d', '#9d174d', '#831843'];
const blue: MantineColorsTuple = ['#eef1ff', '#e0e7ff', '#bcc7ff', '#96a6ff', '#768aff', '#6278ff', '#4f6bff', '#4338ca', '#3730a3', '#2c2783'];

export const theme = createTheme({
  colors: { coral, gray: stone, red: danger, yellow: amber, green, pink, blue },
  primaryColor: 'coral',
  primaryShade: 6,
  black: '#18181b',
  white: '#ffffff',
  fontFamily: '"Dash Text", system-ui, -apple-system, "Segoe UI", sans-serif',
  fontFamilyMonospace: '"Dash Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
  headings: { fontFamily: '"Dash Head", "Dash Text", system-ui, sans-serif', fontWeight: '800' },
  // Squared-off corners: only status pills and what is asked for by name (xl) stay fully round.
  radius: { xs: '4px', sm: '6px', md: '8px', lg: '10px', xl: '999px' },
  defaultRadius: 'md',
  components: {
    // A notice that something went well is not an alarm: only errors (which pass red) get a colour.
    Notification: { defaultProps: { color: 'dark' } },
    // Named explicitly so the variant is in the markup, where globals.css dresses it.
    Button: Button.extend({ defaultProps: { variant: 'filled' } }),
    // Links are text: the accent dark enough to read on white.
    Anchor: { defaultProps: { c: 'var(--cs-accent-text)' } },
  },
});
