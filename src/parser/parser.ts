import type { ASTNode } from '../ast/nodes';
import { ParseError, ScanError } from '../errors/errors';
import { Scanner } from '../scanner/scanner';
import type { ScannerExtensions } from '../scanner/scanner-extensions';
import { EOF_TOKEN, type Token, TokenKind, type TokenKindId } from '../scanner/token';
import type { ParserContext, ParserExtensions } from './parser-extensions';
import { getInfixBP } from './precedence';

interface TokenReader {
  peek(): Token;
  next(): Token;
  expect(kind: TokenKindId): Token;
}

class TokenArrayReader implements TokenReader {
  private index = 0;

  constructor(
    private readonly tokens: readonly Token[],
    private readonly src: string,
  ) {}

  peek(): Token {
    return this.tokens[this.index] ?? EOF_TOKEN;
  }

  next(): Token {
    const t = this.tokens[this.index];
    if (t === undefined) return EOF_TOKEN;
    this.index++;
    return t;
  }

  expect(kind: TokenKindId): Token {
    const t = this.next();
    if (t.kind !== kind) {
      throw new ScanError(
        `Expected token kind=${kind} but got kind=${t.kind} ("${t.value}")`,
        this.src,
        t.start,
      );
    }
    return t;
  }
}

export class Parser {
  private readonly scanner: TokenReader;
  private readonly extensions?: ParserExtensions;
  private readonly context: ParserContext;

  constructor(
    sourceOrReader: string | TokenReader,
    extensions?: ParserExtensions,
    scannerExtensions?: ScannerExtensions,
  ) {
    this.scanner =
      typeof sourceOrReader === 'string'
        ? new Scanner(sourceOrReader, scannerExtensions)
        : sourceOrReader;
    this.extensions = extensions;
    this.context = {
      peek: () => this.scanner.peek(),
      consume: () => this.scanner.next(),
      expect: kind => this.scanner.expect(kind),
      parseExpression: minBP => this.parseExpression(minBP),
    };
  }

  static fromTokens(src: string, tokens: Token[], extensions?: ParserExtensions): Parser {
    const instance = new Parser(new TokenArrayReader(tokens, src), extensions);
    return instance;
  }

  /**
   * Parse the full source expression and return the root `ASTNode`.
   *
   * @throws {ParseError} on any syntactic error.
   */
  parse(): ASTNode {
    const node = this.parseExpression(0);

    // After parsing a complete expression, only EOF is allowed.
    const trailing = this.scanner.peek();
    if (trailing.kind !== TokenKind.EOF) {
      throw new ParseError(`Unexpected token "${trailing.value}" after expression`, trailing);
    }

    return node;
  }

  private _getInfixBP(kind: TokenKindId): number {
    const custom = this.extensions?.bindingPowers.get(kind);
    if (custom !== undefined) return custom;
    if (typeof kind !== 'number') return 0;
    return getInfixBP(kind as TokenKind);
  }

  private parseExpression(minBP: number): ASTNode {
    // 1. Parse the prefix part (NUD)
    let left = this.nud(this.scanner.next());

    // 2. Consume infix / postfix operators as long as they bind tighter
    while (minBP < this._getInfixBP(this.scanner.peek().kind)) {
      left = this.led(this.scanner.next(), left);
    }

    return left;
  }

  /**
   * NUD - Null Denotation (prefix position)
   */
  private nud(token: Token): ASTNode {
    const customNud = this.extensions?.nudHandlers.get(token.kind);
    if (customNud) {
      return customNud(token, minBP => this.parseExpression(minBP), this.context);
    }
    switch (token.kind) {
      case TokenKind.EOF:
        throw new ParseError('Unexpected end of expression', token);

      default:
        throw new ParseError(`Unexpected token "${token.value}" in expression`, token);
    }
  }

  /**
   * LED - Left Denotation (infix / postfix position)
   */
  private led(op: Token, left: ASTNode): ASTNode {
    const customLed = this.extensions?.ledHandlers.get(op.kind);
    if (customLed) {
      return customLed(op, left, minBP => this.parseExpression(minBP), this.context);
    }
    switch (op.kind) {
      default:
        throw new ParseError(`Unexpected infix operator "${op.value}"`, op);
    }
  }
}

/**
 * Parse `source` into an `ASTNode`.  Shorthand for `new Parser(source).parse()`.
 *
 * @throws {ParseError | ScanError}
 */
export function parse(
  source: string,
  extensions?: ParserExtensions,
  scannerExtensions?: ScannerExtensions,
): ASTNode {
  return new Parser(source, extensions, scannerExtensions).parse();
}
