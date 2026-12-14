import { parse, type ArrowFunctionExpression, type Expression, type FunctionDeclaration, type FunctionExpression, type ObjectExpression, type Pattern, type Program, type SpreadElement, type Statement, type VariableDeclaration } from 'acorn';

/** One caption style as a catalog lists it. `backed`: it draws its own box or outline, so it reads over a bright picture. */
export interface CaptionStyleEntry {
  id: string;
  name?: string;
  description?: string;
  backed?: true;
}

export type CaptionStylesRead = { t: 'ok'; items: CaptionStyleEntry[] } | { t: 'invalid'; message: string };

const MAX_STYLES = 60;
const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/;
/** A list taken from a built-in theme, at the address the renderer serves it or beside the theme's own folder. */
const THEME_STYLES = /^(?:\/library\/themes|\.\.\/\.\.)\/([a-z0-9][a-z0-9-]*)\/captions\/styles\.js$/;
const EXAMPLE = 'export const styles = [{id: "marker-slip", name: "Marker slip", font: "…", css: "…", render: (phrase, t) => "…"}];';

type Helper = ArrowFunctionExpression | FunctionExpression | FunctionDeclaration;
/** What a name stands for, with the names that were in reach where it was written. */
interface Bound {
  node: Expression | FunctionDeclaration;
  scope: Scope;
}
type Scope = Map<string, Bound>;
type Fields = { id?: string; name?: string; description?: string; backed?: boolean };

class Unreadable extends Error {}

const declare = (scope: Scope, declaration: VariableDeclaration | FunctionDeclaration) => {
  if (declaration.type === 'FunctionDeclaration') scope.set(declaration.id.name, { node: declaration, scope });
  else for (const { id, init } of declaration.declarations) if (id.type === 'Identifier' && init) scope.set(id.name, { node: init, scope });
};

/**
 * The caption styles a theme's `captions/styles.js` defines, read from its text. The file is a user's own code, so it is
 * parsed and never run. That covers how the built-in themes write theirs: objects in the list, a helper called with the
 * id (`boxed('column', …)`), a table of values turned into styles (`[['box', 'Box']].map(([id, name]) => …)`), a later
 * `styles.push(…)`, and a list taken from a built-in theme (`...parent`). An entry whose id cannot be read this way
 * is refused, with its line: a storyboard could never name it.
 */
export function readCaptionStyles(code: string, stylesOfTheme: (slug: string) => CaptionStyleEntry[] | undefined): CaptionStylesRead {
  let program: Program;
  try {
    program = parse(code, { ecmaVersion: 'latest', sourceType: 'module', locations: true });
  } catch (error) {
    const line = (error as { loc?: { line: number } }).loc?.line;
    return { t: 'invalid', message: `The caption styles file is not valid JavaScript${line ? `: ${(error as Error).message.replace(/ \(\d+:\d+\)$/, '')} on line ${line}` : ''}. Fix it and save it again.` };
  }

  const top: Scope = new Map();
  /** Local name → the module its `styles` came from. */
  const imported = new Map<string, string>();
  let exported = false;
  for (const statement of program.body) {
    if (statement.type === 'ImportDeclaration') {
      for (const specifier of statement.specifiers) {
        if (specifier.type === 'ImportSpecifier' && specifier.imported.type === 'Identifier' && specifier.imported.name === 'styles') imported.set(specifier.local.name, String(statement.source.value));
      }
    }
    const declaration = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement;
    if (statement.type === 'ExportNamedDeclaration' && declaration?.type === 'VariableDeclaration') {
      exported ||= declaration.declarations.some(({ id }) => id.type === 'Identifier' && id.name === 'styles');
    }
    if (declaration?.type === 'VariableDeclaration' || declaration?.type === 'FunctionDeclaration') declare(top, declaration as VariableDeclaration | FunctionDeclaration);
  }
  const styles = top.get('styles');
  if (!exported || !styles) return { t: 'invalid', message: `Caption styles export a list: ${EXAMPLE}` };

  // A file can be written so that following it takes for ever; a real one needs a few hundred steps.
  let steps = 20_000;
  const step = (node: { loc?: { start: { line: number } } | null }, depth: number) => {
    if (--steps < 0 || depth > 12) throw new Unreadable(`Line ${node.loc?.start.line}: the caption styles are too tangled to read. Write each one out in the list: ${EXAMPLE}`);
  };
  const unreadable = (node: { loc?: { start: { line: number } } | null }) =>
    new Unreadable(
      `Line ${node.loc?.start.line}: the id of this caption style cannot be read from the text, so a storyboard could not name it (the file is not run to find out). ` +
        'Write the id as plain text, in the style itself ({id: "marker-slip", …}) or as what its helper is called with (boxed("marker-slip", …)).',
    );

  /** Follows a name to what it stands for; null for one that is imported or not defined at the top of the file. */
  const follow = (node: Bound['node'], scope: Scope): Bound | null => {
    let at: Bound = { node, scope };
    for (let hop = 0; at.node.type === 'Identifier'; hop++) {
      const next = at.scope.get(at.node.name);
      if (!next || hop > 12) return null;
      at = next;
    }
    return at;
  };
  const literal = (node: Expression, scope: Scope): unknown => {
    const found = follow(node, scope)?.node;
    if (found?.type === 'Literal') return found.value;
    return found?.type === 'TemplateLiteral' && found.expressions.length === 0 ? found.quasis[0]?.value.cooked : undefined;
  };

  const objectFields = (object: ObjectExpression, scope: Scope, depth: number): Fields => {
    const fields: Fields = {};
    for (const property of object.properties) {
      step(property, depth);
      if (property.type === 'SpreadElement') {
        Object.assign(fields, fieldsOf(property.argument, scope, depth + 1));
        continue;
      }
      const key = property.computed ? null : property.key.type === 'Identifier' ? property.key.name : property.key.type === 'Literal' ? property.key.value : null;
      if (key !== 'id' && key !== 'name' && key !== 'description' && key !== 'backed') continue;
      const value = literal(property.value, scope);
      if (key === 'backed') fields.backed = value === true;
      else fields[key] = typeof value === 'string' ? value : undefined;
    }
    return fields;
  };

  /** The entry at a place in a written-out list; undefined past its end, or after a `...` that moves the places. */
  const at = (list: (Expression | SpreadElement | null)[], index: number, scope: Scope): Bound | undefined => {
    const entry = list[index];
    return entry && entry.type !== 'SpreadElement' && !list.slice(0, index).some((other) => other?.type === 'SpreadElement') ? { node: entry, scope } : undefined;
  };
  /** Lets a helper's parameter stand for what it was given, taking `[id, name]` and `{id, name}` apart. */
  const bind = (pattern: Pattern, given: Bound | undefined, scope: Scope, home: Scope): void => {
    if (pattern.type === 'AssignmentPattern') return bind(pattern.left, given ?? { node: pattern.right, scope: home }, scope, home);
    if (pattern.type === 'Identifier') {
      scope.delete(pattern.name);
      if (given) scope.set(pattern.name, given);
      return;
    }
    const value = given && follow(given.node, given.scope);
    if (pattern.type === 'ArrayPattern') {
      const list = value?.node.type === 'ArrayExpression' ? value.node.elements : [];
      pattern.elements.forEach((element, index) => element && bind(element, value ? at(list, index, value.scope) : undefined, scope, home));
    }
    if (pattern.type === 'ObjectPattern') {
      const properties = value?.node.type === 'ObjectExpression' ? value.node.properties : [];
      for (const wanted of pattern.properties) {
        if (wanted.type !== 'Property' || wanted.computed || wanted.key.type !== 'Identifier') continue;
        const { name } = wanted.key;
        const found = properties.find((property) => property.type === 'Property' && !property.computed && property.key.type === 'Identifier' && property.key.name === name);
        bind(wanted.value, value && found?.type === 'Property' ? { node: found.value, scope: value.scope } : undefined, scope, home);
      }
    }
  };
  const helperAt = (node: Expression, scope: Scope): Bound | null => {
    const found = follow(node, scope);
    return found && ['ArrowFunctionExpression', 'FunctionExpression', 'FunctionDeclaration'].includes(found.node.type) ? found : null;
  };

  /** The object a helper returns, with its parameters standing for what it was called with. */
  const helperFields = (helper: Bound, args: (Expression | SpreadElement)[], caller: Scope, depth: number): Fields | null => {
    const { params, body } = helper.node as Helper;
    const scope: Scope = new Map(helper.scope);
    params.forEach((param, index) => bind(param, at(args, index, caller), scope, helper.scope));
    if (body.type !== 'BlockStatement') return fieldsOf(body, scope, depth);
    for (const statement of body.body as Statement[]) {
      if (statement.type === 'VariableDeclaration' || statement.type === 'FunctionDeclaration') declare(scope, statement);
      if (statement.type === 'ReturnStatement') return statement.argument ? fieldsOf(statement.argument, scope, depth) : null;
    }
    return null;
  };

  const fieldsOf = (node: Expression, scope: Scope, depth: number): Fields | null => {
    step(node, depth);
    const found = follow(node, scope);
    if (found?.node.type === 'ObjectExpression') return objectFields(found.node, found.scope, depth);
    if (found?.node.type !== 'CallExpression' || found.node.callee.type === 'Super') return null;
    const helper = helperAt(found.node.callee, found.scope);
    return helper && helperFields(helper, found.node.arguments, found.scope, depth + 1);
  };

  const items: CaptionStyleEntry[] = [];
  const keep = (entry: CaptionStyleEntry) => {
    // The renderer takes the first style of a name.
    if (!items.some((item) => item.id === entry.id)) items.push(entry);
    if (items.length > MAX_STYLES) throw new Unreadable(`A theme holds up to ${MAX_STYLES} caption styles of its own.`);
  };
  const add = (entry: Expression, fields: Fields | null) => {
    const { id, name, description, backed } = fields ?? {};
    if (id === undefined) throw unreadable(entry);
    if (!ID.test(id)) throw new Unreadable(`Line ${entry.loc?.start.line}: "${id.slice(0, 60)}" cannot be a caption style’s id. Use up to 40 letters, digits, hyphens and underscores, such as "marker-slip".`);
    keep({ id, ...(name ? { name: name.slice(0, 80) } : {}), ...(description ? { description: description.slice(0, 600) } : {}), ...(backed ? { backed } : {}) });
  };
  const addAll = (entries: (Expression | SpreadElement | null)[], scope: Scope, depth: number) => {
    for (const entry of entries) {
      if (!entry) continue;
      step(entry, depth);
      if (entry.type === 'SpreadElement') addList(entry.argument, scope, depth + 1);
      else add(entry, fieldsOf(entry, scope, depth));
    }
  };
  const addList = (node: Expression, scope: Scope, depth: number) => {
    const found = follow(node, scope);
    if (found?.node.type === 'ArrayExpression') return addAll(found.node.elements, found.scope, depth);
    // A table of values, each made into a style: [['box', 'Box'], …].map(([id, name]) => ({id, name, …}))
    if (found?.node.type === 'CallExpression' && found.node.callee.type === 'MemberExpression' && found.node.callee.object.type !== 'Super') {
      const { callee, arguments: args } = found.node;
      const table = callee.property.type === 'Identifier' && callee.property.name === 'map' ? follow(callee.object as Expression, found.scope) : null;
      const helper = args[0] && args[0].type !== 'SpreadElement' ? helperAt(args[0], found.scope) : null;
      if (table?.node.type === 'ArrayExpression' && helper) {
        for (const row of table.node.elements) {
          if (!row || row.type === 'SpreadElement') throw unreadable(row ?? table.node);
          step(row, depth);
          add(row, helperFields(helper, [row], table.scope, depth + 1));
        }
        return;
      }
    }
    const source = node.type === 'Identifier' ? imported.get(node.name) : undefined;
    const theirs = source && stylesOfTheme(THEME_STYLES.exec(source)?.[1] ?? '');
    if (!theirs) {
      throw new Unreadable(
        `Line ${node.loc?.start.line}: these caption styles cannot be read from the text (the file is not run to find out). Write them out in the list, ${EXAMPLE} ` +
          'or take a built-in theme’s: import {styles as parent} from "/library/themes/<theme>/captions/styles.js"; export const styles = [...parent, {…}];',
      );
    }
    theirs.forEach(keep);
  };

  try {
    addList(styles.node as Expression, styles.scope, 0);
    for (const statement of program.body) {
      const call = statement.type === 'ExpressionStatement' && statement.expression.type === 'CallExpression' ? statement.expression : null;
      if (call?.callee.type !== 'MemberExpression' || call.callee.object.type !== 'Identifier' || call.callee.object.name !== 'styles') continue;
      if (call.callee.property.type === 'Identifier' && call.callee.property.name === 'push') addAll(call.arguments, top, 0);
    }
  } catch (error) {
    if (error instanceof Unreadable) return { t: 'invalid', message: error.message };
    throw error;
  }
  return items.length > 0 ? { t: 'ok', items } : { t: 'invalid', message: `The list of caption styles is empty, and it takes the place of the parent theme’s. Write at least one: ${EXAMPLE}` };
}
