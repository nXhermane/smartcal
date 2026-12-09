import type { JITNodeGenerator } from '../compiler/jit-extensions';
import type { VMNodeVisitor } from '../compiler/vm-extensions';
import { PluginRegistrationError } from '../errors/errors';
import type { ASTNode } from './nodes';

/**
 * Function used by AST traversal algorithms (such as variable extraction)
 * to locate child AST nodes within a custom AST node type.
 *
 * @param node - The custom AST node to inspect
 * @returns An array of child AST nodes contained inside this node
 */
export type ASTChildrenExtractor = (node: Record<string, unknown>) => ASTNode[];

/** Complete set of AST behavior supplied by a plugin for one custom node type. */
export interface ASTNodeDefinition {
  readonly type: string;
  readonly children: ASTChildrenExtractor;
  readonly variables?: (node: Record<string, unknown>) => readonly string[];
  readonly evaluateVM: VMNodeVisitor;
  readonly generateJIT: JITNodeGenerator;
}

export interface ASTExtensions {
  readonly definitions: ReadonlyMap<string, ASTNodeDefinition>;
}

export class ASTExtensionsBuilder {
  private readonly _definitions: Map<string, ASTNodeDefinition> = new Map();

  addNodeDefinition(definition: ASTNodeDefinition): void {
    if (this._definitions.has(definition.type)) {
      throw new PluginRegistrationError(
        `AST node type "${definition.type}" is already registered.`,
      );
    }
    this._definitions.set(definition.type, definition);
  }

  build(): ASTExtensions {
    return {
      definitions: new Map(this._definitions),
    };
  }
}
