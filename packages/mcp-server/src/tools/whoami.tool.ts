import { Type } from 'typebox';
import { defineTool, unwrap } from './tool';

export const whoami = defineTool({
  name: 'contentskills_whoami',
  title: 'Who am I',
  description:
    'Returns the ContentSkills account this connection is signed in as. Use it to confirm the connection works.',
  input: Type.Object({}, { additionalProperties: false }),
  readOnly: true,
  run: async (_input, { api }) => unwrap(await api.me.get()),
});
