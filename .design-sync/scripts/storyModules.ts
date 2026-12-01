// Reads a CSF story module's shape from its source, with the TypeScript
// compiler API: the meta's and each story's keys and tags, and the module's
// imports. The adapter generator (previewGenerator.ts) and the contract checks
// (src/contracts/designSyncStories.ts) share it, so both see a story the same way.
//
// Runs under Node's type stripping (npm run generate-previews): erasable
// syntax only, and relative imports carry their .ts extension.
import ts from "typescript";

/** The tag that makes a story feed a Claude Design adapter (ADR 0007, amended in #446). */
export const DESIGN_SYNC_TAG = "design-sync";

/** An object a module exports as its meta or as a story, as far as its source shows it. */
export interface ObjectShape {
  /** An object literal, after unwrapping `satisfies`, `as` and parentheses. */
  isLiteral: boolean;
  /** Its own property names, in source order (a literal only). */
  keys: string[];
  /** Whether it spreads another object at its top level. */
  hasSpread: boolean;
  /** Whether a `tags` property follows its last spread, so the spread cannot change its tags. */
  hasOwnTags: boolean;
  /** The string literals of its own `tags` array. */
  tags: string[];
  /** 1-based line of the object, for messages. */
  line: number;
}

export interface StoryShape extends ObjectShape {
  /** The export name. */
  name: string;
}

export interface ImportShape {
  specifier: string;
  /** `import type { … }`, or every named binding marked `type`. */
  typeOnly: boolean;
  line: number;
}

export interface StoryModuleShape {
  /** The default export (the meta), or null when the module has none. */
  meta: ObjectShape | null;
  /** Every named value export: in CSF each one is a story. */
  stories: StoryShape[];
  imports: ImportShape[];
}

const isTaggedShape = (shape: ObjectShape) => shape.tags.includes(DESIGN_SYNC_TAG);

/** Whether a story feeds a Claude Design adapter. */
export const isTagged = (story: StoryShape) => isTaggedShape(story);

function unwrap(expression: ts.Expression): ts.Expression {
  let current = expression;
  while (ts.isSatisfiesExpression(current) || ts.isAsExpression(current) || ts.isParenthesizedExpression(current)) {
    current = current.expression;
  }
  return current;
}

function propertyName(name: ts.PropertyName): string | null {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) return name.text;
  return null;
}

function shapeOf(expression: ts.Expression | undefined, source: ts.SourceFile): ObjectShape {
  const node = expression ? unwrap(expression) : undefined;
  const line = source.getLineAndCharacterOfPosition((node ?? source).getStart(source)).line + 1;
  if (!node || !ts.isObjectLiteralExpression(node)) {
    return { isLiteral: false, keys: [], hasSpread: false, hasOwnTags: false, tags: [], line };
  }
  const keys: string[] = [];
  const tags: string[] = [];
  let hasSpread = false;
  let hasOwnTags = false;
  for (const property of node.properties) {
    if (ts.isSpreadAssignment(property)) {
      hasSpread = true;
      hasOwnTags = false;
      continue;
    }
    const name = property.name ? propertyName(property.name) : null;
    if (name === null) continue;
    keys.push(name);
    if (name !== "tags") continue;
    hasOwnTags = true;
    tags.length = 0;
    const initializer = ts.isPropertyAssignment(property) ? unwrap(property.initializer) : undefined;
    if (initializer && ts.isArrayLiteralExpression(initializer)) {
      for (const element of initializer.elements) {
        if (ts.isStringLiteralLike(element)) tags.push(element.text);
      }
    }
  }
  return { isLiteral: true, keys, hasSpread, hasOwnTags, tags, line };
}

const hasModifier = (node: ts.Node, kind: ts.SyntaxKind) =>
  ts.canHaveModifiers(node) && (ts.getModifiers(node) ?? []).some((modifier) => modifier.kind === kind);

/** The shape of a story module, from its source text. */
export function parseStoryModule(fileName: string, text: string): StoryModuleShape {
  const source = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const constants = new Map<string, ts.Expression | undefined>();
  const stories: StoryShape[] = [];
  const imports: ImportShape[] = [];
  let metaExpression: ts.Expression | undefined;
  let hasDefault = false;

  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)) {
      const clause = statement.importClause;
      const named = clause?.namedBindings && ts.isNamedImports(clause.namedBindings) ? clause.namedBindings : undefined;
      const typeOnly =
        clause !== undefined &&
        (clause.isTypeOnly ||
          (clause.name === undefined && named !== undefined && named.elements.length > 0 && named.elements.every((element) => element.isTypeOnly)));
      imports.push({
        specifier: statement.moduleSpecifier.text,
        typeOnly,
        line: source.getLineAndCharacterOfPosition(statement.getStart(source)).line + 1,
      });
      continue;
    }
    if (ts.isVariableStatement(statement)) {
      const exported = hasModifier(statement, ts.SyntaxKind.ExportKeyword);
      for (const declaration of statement.declarationList.declarations) {
        if (!ts.isIdentifier(declaration.name)) continue;
        constants.set(declaration.name.text, declaration.initializer);
        if (exported) stories.push({ name: declaration.name.text, ...shapeOf(declaration.initializer, source) });
      }
      continue;
    }
    if (ts.isFunctionDeclaration(statement) && statement.name && hasModifier(statement, ts.SyntaxKind.ExportKeyword)) {
      if (hasModifier(statement, ts.SyntaxKind.DefaultKeyword)) {
        hasDefault = true;
      } else {
        stories.push({ name: statement.name.text, ...shapeOf(undefined, source), line: source.getLineAndCharacterOfPosition(statement.getStart(source)).line + 1 });
      }
      continue;
    }
    if (ts.isExportAssignment(statement) && !statement.isExportEquals) {
      hasDefault = true;
      const expression = unwrap(statement.expression);
      metaExpression = ts.isIdentifier(expression) ? constants.get(expression.text) : expression;
    }
  }

  return { meta: hasDefault ? shapeOf(metaExpression, source) : null, stories, imports };
}
