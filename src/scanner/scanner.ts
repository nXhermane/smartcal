import { ScanError } from '../errors/errors';
import { encodeTwoCharKey, type ScannerExtensions } from './scanner-extensions';
import { EOF_TOKEN, type Token, TokenKind, type TokenKindId } from './token';

const NO_TOKEN_HANDLERS: readonly [] = Object.freeze([]);

export class Scanner {
  /** Current read position in `src`. */
  private pos = 0;
  private readonly advance = (n: number): void => {
    this.pos += n;
  };
  private readonly len: number;
  /** One-token lookahead cache. `null` means "not yet scanned". */
  private _peeked: Token | null = null;

  constructor(
    private readonly src: string,
    private readonly extensions?: ScannerExtensions,
  ) {
    this.len = src.length;
  }

  /**
   * Look at the next token without consuming it.
   * Subsequent calls return the same token until `next()` is called.
   */
  peek(): Token {
    if (this._peeked === null) {
      this._peeked = this._scan();
    }
    return this._peeked;
  }

  /**
   * Consume and return the next token.
   */
  next(): Token {
    if (this._peeked !== null) {
      const t = this._peeked;
      this._peeked = null;
      return t;
    }
    return this._scan();
  }

  /**
   * Consume the next token and assert it matches `kind`.
   * Throws `ScanError` if it does not.
   */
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

  /**
   * Consume and return all remaining tokens until EOF.
   * Useful for debugging, testing and benchmark measurements.
   */
  scanTokens(): Token[] {
    const tokens: Token[] = [];
    for (;;) {
      const t = this.next();
      tokens.push(t);
      if (t.kind === TokenKind.EOF) break;
    }
    return tokens;
  }

  private _scan(): Token {
    // Skip whitespace (charCode <= 32 covers space, tab, CR, LF)
    while (this.pos < this.len && this.src.charCodeAt(this.pos) <= 32) {
      this.pos++;
    }

    if (this.pos >= this.len) {
      return EOF_TOKEN;
    }

    const start = this.pos;
    const ch = this.src.charCodeAt(this.pos);

    // 0. Custom token handlers (plugin extensions, in registration order).
    if (this.extensions !== undefined) {
      const indexedHandlers = this.extensions.tokenHandlersByFirstChar;
      const handlers =
        indexedHandlers === undefined
          ? this.extensions.tokenHandlers
          : ch < indexedHandlers.length
            ? (indexedHandlers[ch] ?? NO_TOKEN_HANDLERS)
            : (this.extensions.nonAsciiTokenHandlers ?? this.extensions.tokenHandlers);
      for (const handler of handlers) {
        const before = this.pos;
        const token = handler(ch, this.src, this.pos, this.advance);
        if (token !== null) return token;
        // Handlers returning null must not advance; restore position defensively.
        if (this.pos !== before) this.pos = before;
      }
    }

    // Two-character tokens are supplied by registered extensions.
    if (this.pos + 1 < this.len) {
      const next = this.src.charCodeAt(this.pos + 1);
      const twoChar = this._twoCharOp(ch, next);
      if (twoChar !== TokenKind.EOF) {
        const value = this.src.slice(this.pos, this.pos + 2);
        this.pos += 2;
        return { kind: twoChar, value, start };
      }
    }

    // Single-character tokens are supplied by registered extensions.
    this.pos++;
    const kind = this._singleCharOp(ch);
    if (kind === TokenKind.EOF) {
      throw new ScanError(
        `Unexpected character "${this.src[start]}" (U+${ch.toString(16).toUpperCase().padStart(4, '0')})`,
        this.src,
        start,
      );
    }
    return { kind, value: this.src.charAt(start), start };
  }

  /**
   * Detects two-character tokens registered by extensions.
   */
  private _twoCharOp(c1: number, c2: number): TokenKindId {
    const custom = this.extensions?.twoCharOps.get(encodeTwoCharKey(c1, c2));
    if (custom !== undefined) return custom;
    return TokenKind.EOF; // sentinel — not a two-char op
  }

  /** Returns a registered single-character token or the unrecognised sentinel. */
  private _singleCharOp(ch: number): TokenKindId {
    const custom = this.extensions?.singleCharOps.get(ch);
    if (custom !== undefined) return custom;
    return TokenKind.EOF;
  }
}
