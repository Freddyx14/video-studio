import { parse, type AnyNode, type ArrowFunctionExpression, type Expression, type FunctionDeclaration, type FunctionExpression, type ObjectExpression, type Pattern, type Program, type SpreadElement, type Statement, type VariableDeclaration } from 'acorn';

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
/** `backed` is left out when the file does not say. `why`: the reason the id could not be read, for the message. */
type Fields = { id?: string; name?: string; description?: string; backed?: boolean; why?: string };

class Unreadable extends Error {}

/** What changes a list in place. Of these, only a `styles.push(…)` at the top of the file is followed. */
const CHANGES_A_LIST = new Set(['push', 'unshift', 'splice', 'pop', 'shift', 'sort', 'reverse', 'fill', 'copyWithin']);
const isNode = (value: unknown): value is AnyNode => typeof value === 'object' && value !== null && typeof (value as { type?: unknown }).type === 'string';
const isFunction = (node: AnyNode) => node.type === 'ArrowFunctionExpression' || node.type === 'FunctionExpression' || node.type === 'FunctionDeclaration';
/** Every node of the tree; `visit` answers false to leave out what is inside one. Not by calling itself: a file can nest deeper than the stack allows. */
const everyNode = (root: AnyNode, visit: (node: AnyNode) => boolean | void) => {
  const waiting: AnyNode[] = [root];
  for (let node = waiting.pop(); node; node = waiting.pop()) {
    if (visit(node) === false) continue;
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) for (const child of value) isNode(child) && waiting.push(child);
      else if (isNode(value)) waiting.push(value);
    }
  }
};

/** Every name a pattern gives a value to: `{id, more: [name], ...rest}` gives id, name and rest. */
const namesIn = (pattern: Pattern | null, names: string[] = []): string[] => {
  if (pattern?.type === 'Identifier') names.push(pattern.name);
  else if (pattern?.type === 'AssignmentPattern') namesIn(pattern.left, names);
  else if (pattern?.type === 'RestElement') namesIn(pattern.argument, names);
  else if (pattern?.type === 'ArrayPattern') for (const element of pattern.elements) namesIn(element, names);
  else if (pattern?.type === 'ObjectPattern') for (const property of pattern.properties) namesIn(property.type === 'Property' ? property.value : property.argument, names);
  return names;
};

/** A name declared here hides one of the same name from further out, also when what it holds cannot be read. */
const declare = (scope: Scope, declaration: VariableDeclaration | FunctionDeclaration) => {
  if (declaration.type === 'FunctionDeclaration') return void scope.set(declaration.id.name, { node: declaration, scope });
  for (const { id, init } of declaration.declarations) {
    for (const name of namesIn(id)) scope.delete(name);
    if (id.type === 'Identifier' && init) scope.set(id.name, { node: init, scope });
  }
};

/**
 * The caption styles a theme's `captions/styles.js` defines, read from its text. The file is a user's own code, so it is
 * parsed and never run. That covers how the built-in themes write theirs: objects in the list, a helper called with the
 * id (`boxed('column', …)`), a table of values turned into styles (`[['box', 'Box']].map(([id, name]) => …)`), a later
 * `styles.push(…)`, and a list taken from a built-in theme (`...parent`). An entry whose id cannot be read this way
 * is refused, with its line: a storyboard could never name it. So is a file where what was read may not be what runs:
 * the list changed somewhere that is not followed (in a loop, a condition or a function), or an id held by a name
 * that is given a new value.
 *
 * `parent` is the built-in theme the file's own theme is made from. Its catalog says which of its styles have a box
 * of their own (`backed`), and its styles.js does not, so a style that keeps a parent's id keeps the parent's `backed`
 * unless the file says `backed` itself: a file that starts as a copy of the parent's loses nothing.
 */
export function readCaptionStyles(code: string, stylesOfTheme: (slug: string) => CaptionStyleEntry[] | undefined, parent?: string): CaptionStylesRead {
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
  /** What the list is called inside the file: `styles`, or the name in `export {mine as styles}`. */
  let listName: string | null = null;
  for (const statement of program.body) {
    if (statement.type === 'ImportDeclaration') {
      for (const specifier of statement.specifiers) {
        if (specifier.type === 'ImportSpecifier' && specifier.imported.type === 'Identifier' && specifier.imported.name === 'styles') imported.set(specifier.local.name, String(statement.source.value));
      }
    }
    const declaration = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement;
    if (statement.type === 'ExportNamedDeclaration' && declaration?.type === 'VariableDeclaration') {
      if (declaration.declarations.some(({ id }) => id.type === 'Identifier' && id.name === 'styles')) listName = 'styles';
    }
    if (statement.type === 'ExportNamedDeclaration' && !statement.source) {
      for (const { local, exported } of statement.specifiers) {
        if (local.type === 'Identifier' && exported.type === 'Identifier' && exported.name === 'styles') listName = local.name;
      }
    }
    if (declaration?.type === 'VariableDeclaration' || declaration?.type === 'FunctionDeclaration') declare(top, declaration as VariableDeclaration | FunctionDeclaration);
  }
  const styles = listName === null ? undefined : top.get(listName);
  if (!styles) return { t: 'invalid', message: `Caption styles export a list: ${EXAMPLE}` };

  // A file can be written so that following it takes for ever; a real one needs a few hundred steps.
  let steps = 20_000;
  const step = (node: { loc?: { start: { line: number } } | null }, depth: number) => {
    if (--steps < 0 || depth > 12) throw new Unreadable(`Line ${node.loc?.start.line}: the caption styles are too tangled to read. Write each one out in the list: ${EXAMPLE}`);
  };
  const unreadable = (node: { loc?: { start: { line: number } } | null }, why = '') =>
    new Unreadable(
      `Line ${node.loc?.start.line}: the id of this caption style cannot be read from the text, so a storyboard could not name it (the file is not run to find out). ${why}` +
        'Write the id as plain text, in the style itself ({id: "marker-slip", …}) or as what its helper is called with (boxed("marker-slip", …)).',
    );

  /** `styles.push(…)` as a statement of its own at the top of the file: the one change to the list that is followed. */
  const pushes = program.body.flatMap((statement) => {
    const call = statement.type === 'ExpressionStatement' && statement.expression.type === 'CallExpression' ? statement.expression : null;
    const callee = call?.callee.type === 'MemberExpression' && !call.callee.computed ? call.callee : null;
    return call && callee?.object.type === 'Identifier' && callee.object.name === listName && callee.property.type === 'Identifier' && callee.property.name === 'push' ? [call] : [];
  });

  // What is read from the text holds only if nothing changes it afterwards. So one look over the whole file, by name
  // and not by where the name is in reach: two things of one name are then both left unread, which is safe, where
  // telling them apart wrongly would be a guess. A list or a style changed through another name for it is not seen.
  /** Names whose value is changed after they were declared (`x = …`, `x += …`, `x++`, `x.id = …`, `delete x.id`, `x.push(…)`, `Object.assign(x, …)`), and the first line that does. */
  const changed = new Map<string, number>();
  const noteChange = (written: AnyNode, line: number): void => {
    // `a.b.c = …` changes what `a` holds. A loop, not a call for each dot: such a chain can be as long as the file.
    let target = written;
    while (target.type === 'MemberExpression') target = target.object;
    switch (target.type) {
      case 'Identifier':
        changed.set(target.name, Math.min(changed.get(target.name) ?? line, line));
        return;
      case 'ArrayPattern':
        for (const element of target.elements) if (element) noteChange(element, line);
        return;
      case 'ObjectPattern':
        for (const property of target.properties) noteChange(property.type === 'Property' ? property.value : property.argument, line);
        return;
      case 'AssignmentPattern':
        return noteChange(target.left, line);
      case 'RestElement':
        return noteChange(target.argument, line);
      default:
    }
  };
  everyNode(program, (node) => {
    const line = node.loc?.start.line ?? 0;
    if (node.type === 'AssignmentExpression') noteChange(node.left, line);
    else if (node.type === 'UpdateExpression') noteChange(node.argument, line);
    else if (node.type === 'UnaryExpression' && node.operator === 'delete') noteChange(node.argument, line);
    else if ((node.type === 'ForOfStatement' || node.type === 'ForInStatement') && node.left.type !== 'VariableDeclaration') noteChange(node.left, line);
    else if (node.type === 'CallExpression' && node.callee.type === 'MemberExpression' && node.callee.object.type === 'Identifier' && !pushes.includes(node)) {
      // rows.push(…), rows.sort(), Object.assign(base, …): what the name holds is no longer what it was written as.
      const { computed, object, property } = node.callee;
      const method = computed ? (property.type === 'Literal' ? String(property.value) : null) : property.type === 'Identifier' ? property.name : null;
      if (method === null || CHANGES_A_LIST.has(method)) noteChange(object, line);
      else if (object.name === 'Object' && method === 'assign' && node.arguments[0]) noteChange(node.arguments[0], line);
    }
  });
  const listChange = changed.get(listName ?? '');
  if (listChange !== undefined) {
    return {
      t: 'invalid',
      message:
        `Line ${listChange}: the list of caption styles is changed here in a way that cannot be read from the text (the file is not run to find out), so a storyboard could not name what it adds. ` +
        `Write each style in the list itself, or add it with ${listName}.push({id: "marker-slip", …}) as a line of its own, outside any loop, condition or function.`,
    };
  }

  /** Why the last thing followed could not be read, when there is more to say than that it could not. */
  let reason = '';
  /** That reason as a sentence for the message, once: the next entry starts without it. */
  const takeReason = (): string => {
    const said = reason;
    reason = '';
    return said;
  };
  /** Follows a name to what it stands for; null for one that is imported, not defined at the top of the file, or given a new value later. */
  const follow = (node: Bound['node'], scope: Scope): Bound | null => {
    let at: Bound = { node, scope };
    for (let hop = 0; at.node.type === 'Identifier'; hop++) {
      const line = changed.get(at.node.name);
      if (line !== undefined) {
        reason = `What "${at.node.name}" holds is changed on line ${line} (names are followed as they are written), so it cannot be read here. `;
        return null;
      }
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
    let fields: Fields = {};
    for (const property of object.properties) {
      step(property, depth);
      // What cannot be read may hold an id of its own, which takes the place of one written before it: only what
      // comes after it stands.
      const unknown = (): Fields => ({ why: `What line ${property.loc?.start.line} puts into this style cannot be read and could be an id of its own: write the id after it. ` });
      if (property.type === 'SpreadElement') {
        const spread = fieldsOf(property.argument, scope, depth + 1);
        fields = spread ? { ...fields, ...spread } : unknown();
        continue;
      }
      const key = property.computed ? literal(property.key as Expression, scope) : property.key.type === 'Identifier' ? property.key.name : property.key.type === 'Literal' ? property.key.value : null;
      if (property.computed && typeof key !== 'string') {
        fields = unknown();
        continue;
      }
      if (key !== 'id' && key !== 'name' && key !== 'description' && key !== 'backed') continue;
      takeReason();
      const value = literal(property.value, scope);
      if (key === 'backed') fields.backed = value === true ? true : value === false ? false : undefined;
      else fields[key] = typeof value === 'string' ? value : undefined;
      if (key === 'id') fields.why = fields.id === undefined ? takeReason() : undefined;
    }
    return fields;
  };

  /** The entry at a place in a written-out list; undefined past its end, or after a `...` that moves the places. */
  const at = (list: (Expression | SpreadElement | null)[], index: number, scope: Scope): Bound | undefined => {
    const entry = list[index];
    return entry && entry.type !== 'SpreadElement' && !list.slice(0, index).some((other) => other?.type === 'SpreadElement') ? { node: entry, scope } : undefined;
  };
  /** The name a written-out object keeps a value under; null for `[computed]: …` and for `...spread`. */
  const keyOf = (property: ObjectExpression['properties'][number]): string | null =>
    property.type !== 'Property' || property.computed ? null : property.key.type === 'Identifier' ? property.key.name : property.key.type === 'Literal' ? String(property.key.value) : null;
  /** What a written-out object holds under a name: the last one written wins, and after it a `...spread` or a `[computed]` key could hold another, which the text does not settle. */
  const held = (properties: ObjectExpression['properties'], name: string): Expression | undefined => {
    let found: Expression | undefined;
    for (const property of properties) {
      const key = keyOf(property);
      if (key === null) found = undefined;
      else if (key === name && property.type === 'Property') found = property.value;
    }
    return found;
  };
  /**
   * Lets a helper's parameter stand for what it was given, taking `[id, name]` and `{id, name, ...rest}` apart. Every
   * name of the pattern is out of the scope before this is called, so one that gets nothing here holds nothing.
   */
  const bind = (pattern: Pattern, given: Bound | undefined, scope: Scope): void => {
    // A default is worked out inside the helper, where the parameters before it are in reach.
    if (pattern.type === 'AssignmentPattern') return bind(pattern.left, given ?? { node: pattern.right, scope }, scope);
    if (pattern.type === 'Identifier') {
      if (given) scope.set(pattern.name, given);
      return;
    }
    const value = given && follow(given.node, given.scope);
    if (pattern.type === 'ArrayPattern') {
      const list = value?.node.type === 'ArrayExpression' ? value.node.elements : [];
      pattern.elements.forEach((element, index) => element && element.type !== 'RestElement' && bind(element, value ? at(list, index, value.scope) : undefined, scope));
    }
    if (pattern.type === 'ObjectPattern') {
      const object = value?.node.type === 'ObjectExpression' ? value.node : null;
      /** The names taken out so far; null once one of them cannot be read, and then what is left cannot be either. */
      let taken: string[] | null = [];
      for (const wanted of pattern.properties) {
        if (wanted.type === 'RestElement') {
          // What is left of an object written out in full, as an object of its own.
          const rest = object && value && taken && object.properties.every((property) => keyOf(property) !== null) ? object.properties.filter((property) => !taken?.includes(keyOf(property) ?? '')) : null;
          bind(wanted.argument, object && value && rest ? { node: { ...object, properties: rest }, scope: value.scope } : undefined, scope);
          continue;
        }
        const name = wanted.computed ? null : wanted.key.type === 'Identifier' ? wanted.key.name : wanted.key.type === 'Literal' ? String(wanted.key.value) : null;
        if (name === null) {
          taken = null;
          continue;
        }
        taken?.push(name);
        const found = object ? held(object.properties, name) : undefined;
        bind(wanted.value, value && found ? { node: found, scope: value.scope } : undefined, scope);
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
    // A parameter hides a name of the same spelling from further out, also when it is given nothing that can be read.
    for (const param of params) for (const name of namesIn(param)) scope.delete(name);
    params.forEach((param, index) => param.type !== 'RestElement' && bind(param, at(args, index, caller), scope));
    if (body.type !== 'BlockStatement') return fieldsOf(body, scope, depth);
    for (const statement of body.body as Statement[]) {
      if (statement.type === 'VariableDeclaration' || statement.type === 'FunctionDeclaration') declare(scope, statement);
      if (statement.type === 'ClassDeclaration') scope.delete(statement.id.name);
      if (statement.type === 'ReturnStatement') return statement.argument ? fieldsOf(statement.argument, scope, depth) : null;
      // A return inside a condition or a loop: which style comes back depends on what the helper is given.
      if (returnsWithin(statement)) {
        reason = `Its helper returns in more than one place (line ${statement.loc?.start.line}), so which style it makes cannot be read. `;
        return null;
      }
    }
    return null;
  };
  /** Whether a statement of a helper's body returns from the helper somewhere inside it. Kept: a helper is called many times. */
  const returning = new WeakMap<Statement, boolean>();
  const returnsWithin = (statement: Statement): boolean => {
    let found = returning.get(statement);
    if (found === undefined) {
      found = false;
      everyNode(statement, (node) => {
        if (node.type === 'ReturnStatement') found = true;
        return !found && !isFunction(node);
      });
      returning.set(statement, found);
    }
    return found;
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
  /** Which of the parent theme's styles have a box of their own: its catalog says so, its styles.js does not. */
  const parents = new Map((parent ? (stylesOfTheme(parent) ?? []) : []).map((style) => [style.id, style.backed === true]));
  /** One entry of the list. `read` is called here so that the reason a name stopped it is this entry's own. */
  const add = (entry: Expression, read: () => Fields | null) => {
    takeReason();
    const fields = read();
    const { id, name, description, backed, why } = fields ?? {};
    if (id === undefined) throw unreadable(entry, why ?? (fields ? '' : takeReason()));
    if (!ID.test(id)) throw new Unreadable(`Line ${entry.loc?.start.line}: "${id.slice(0, 60)}" cannot be a caption style’s id. Use up to 40 letters, digits, hyphens and underscores, such as "marker-slip".`);
    // A style that keeps a parent's id keeps its box, unless the file says which it is.
    const boxed = backed ?? parents.get(id) ?? false;
    keep({ id, ...(name ? { name: name.slice(0, 80) } : {}), ...(description ? { description: description.slice(0, 600) } : {}), ...(boxed ? { backed: true as const } : {}) });
  };
  const addAll = (entries: (Expression | SpreadElement | null)[], scope: Scope, depth: number) => {
    for (const entry of entries) {
      if (!entry) continue;
      step(entry, depth);
      if (entry.type === 'SpreadElement') addList(entry.argument, scope, depth + 1);
      else add(entry, () => fieldsOf(entry, scope, depth));
    }
  };
  const addList = (node: Expression, scope: Scope, depth: number) => {
    takeReason();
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
          add(row, () => helperFields(helper, [row], table.scope, depth + 1));
        }
        return;
      }
    }
    // A list of another theme's that this file changes (parent.pop()) is no longer the one its catalog lists.
    const source = node.type === 'Identifier' && !changed.has(node.name) ? imported.get(node.name) : undefined;
    const theirs = source && stylesOfTheme(THEME_STYLES.exec(source)?.[1] ?? '');
    if (!theirs) {
      throw new Unreadable(
        `Line ${node.loc?.start.line}: these caption styles cannot be read from the text (the file is not run to find out). ${takeReason()}Write them out in the list, ${EXAMPLE} ` +
          'or take a built-in theme’s: import {styles as parent} from "/library/themes/<theme>/captions/styles.js"; export const styles = [...parent, {…}];',
      );
    }
    theirs.forEach(keep);
  };

  try {
    addList(styles.node as Expression, styles.scope, 0);
    for (const call of pushes) addAll(call.arguments, top, 0);
  } catch (error) {
    if (error instanceof Unreadable) return { t: 'invalid', message: error.message };
    throw error;
  }
  return items.length > 0 ? { t: 'ok', items } : { t: 'invalid', message: `The list of caption styles is empty, and it takes the place of the parent theme’s. Write at least one: ${EXAMPLE}` };
}
