import { PluginRegistrationError } from '../errors/errors';
import type { Token, TokenKindId } from './token';

/**
 * A TokenHandler is called by the scanner while processing a character.
 * It may return a Token (successful scan) or null (defer to later handlers).
 */
export type TokenHandler = (
  ch: number,
  src: string,
  pos: number,
  advance: (n: number) => void,
) => Token | null;

export interface TokenHandlerOptions {
  /** All character codes that may start a token handled by this handler. */
  readonly firstChars: readonly number[];
  /** Whether this handler may also start a token with any non-ASCII character. */
  readonly includeNonAscii?: boolean;
}

interface TokenHandlerRegistration {
  readonly handler: TokenHandler;
  readonly firstChars?: ReadonlySet<number>;
  readonly includeNonAscii: boolean;
}

/**
 * Container for the extensions registered for the Scanner.
 * Immutable after construction — extensions are added
 * via ScannerExtensionsBuilder then frozen.
 */
export interface ScannerExtensions {
  /** Handlers called in order before the core rules. */
  readonly tokenHandlers: readonly TokenHandler[];
  /** Optional precomputed candidates for ASCII starting characters. */
  readonly tokenHandlersByFirstChar?: readonly (readonly TokenHandler[])[];
  /** Optional precomputed candidates for non-ASCII starting characters. */
  readonly nonAsciiTokenHandlers?: readonly TokenHandler[];
  /** Map char1+char2 → token identity for custom two-character operators. */
  readonly twoCharOps: ReadonlyMap<number, TokenKindId>; // key = ch1 << 8 | ch2
  /** Map char → token identity for custom single-character operators. */
  readonly singleCharOps: ReadonlyMap<number, TokenKindId>;
}

/**
 * Mutable builder for ScannerExtensions.
 * Used by BoundPluginContext.
 */
export class ScannerExtensionsBuilder {
  private readonly _tokenHandlerRegistrations: TokenHandlerRegistration[] = [];
  private readonly _twoCharOps: Map<number, TokenKindId> = new Map();
  private readonly _singleCharOps: Map<number, TokenKindId> = new Map();

  addTokenHandler(handler: TokenHandler, options?: TokenHandlerOptions): void {
    this._tokenHandlerRegistrations.push({
      handler,
      firstChars: options === undefined ? undefined : new Set(options.firstChars),
      includeNonAscii: options === undefined || options.includeNonAscii === true,
    });
  }

  /**
   * Registers a custom two-character operator token.
   *
   * The operator is indexed using a 16-bit bitwise shift `(ch1 << 8) | ch2`
   * (via `encodeTwoCharKey`) to avoid any string allocation during the scanner's
   * hot lookup path.
   *
   * @param ch1 - Character code of the first character
   * @param ch2 - Character code of the second character
   * @param kind - TokenKind to produce when both characters match consecutively
   *
   * @example
   * // Register '//' (floor division)
   * const slash = '/'.charCodeAt(0);
   * builder.addTwoCharOp(slash, slash, FloorDivToken);
   */
  addTwoCharOp(ch1: number, ch2: number, kind: TokenKindId): void {
    const key = encodeTwoCharKey(ch1, ch2);
    const existing = this._twoCharOps.get(key);
    if (existing !== undefined && existing !== kind) {
      throw new PluginRegistrationError(
        `Scanner collision: Two-character operator "${String.fromCharCode(ch1, ch2)}" ` +
          `is already registered as token ${existing}.`,
      );
    }
    this._twoCharOps.set(key, kind);
  }

  addSingleCharOp(ch: number, kind: TokenKindId): void {
    const existing = this._singleCharOps.get(ch);
    if (existing !== undefined && existing !== kind) {
      throw new PluginRegistrationError(
        `Scanner collision: Single-character operator "${String.fromCharCode(ch)}" ` +
          `is already registered as token ${existing}.`,
      );
    }
    this._singleCharOps.set(ch, kind);
  }

  build(): ScannerExtensions {
    const tokenHandlers = this._tokenHandlerRegistrations.map(registration => registration.handler);
    const tokenHandlersByFirstChar = Array.from({ length: 128 }, (_, ch) =>
      Object.freeze(
        this._tokenHandlerRegistrations
          .filter(
            registration =>
              registration.firstChars === undefined || registration.firstChars.has(ch),
          )
          .map(registration => registration.handler),
      ),
    );
    const nonAsciiTokenHandlers = Object.freeze(
      this._tokenHandlerRegistrations
        .filter(
          registration =>
            registration.firstChars === undefined ||
            registration.includeNonAscii ||
            Array.from(registration.firstChars).some(ch => ch >= 128),
        )
        .map(registration => registration.handler),
    );

    return {
      tokenHandlers: Object.freeze(tokenHandlers),
      tokenHandlersByFirstChar: Object.freeze(tokenHandlersByFirstChar),
      nonAsciiTokenHandlers,
      twoCharOps: new Map(this._twoCharOps),
      singleCharOps: new Map(this._singleCharOps),
    };
  }
}

/**
 * Encodes two 16-bit character codes into a single 32-bit integer key
 * for fast Map lookups without string concatenation or allocation overhead.
 *
 * @param ch1 - Char code of the first character (e.g. 60 for '<')
 * @param ch2 - Char code of the second character (e.g. 61 for '=')
 * @returns A unique numeric key representing the pair: `(ch1 << 8) | ch2`
 *
 * @example
 * // For "<=" : '<'.charCodeAt(0) is 60, '='.charCodeAt(0) is 61
 * encodeTwoCharKey(60, 61); // returns 15421 ((60 << 8) | 61)
 */
export function encodeTwoCharKey(ch1: number, ch2: number): number {
  return (ch1 << 8) | ch2;
}
